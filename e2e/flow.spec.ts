import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { characters } from "../src/content/characters";

const codes = (): Record<string, string> =>
  JSON.parse(readFileSync(path.join(__dirname, ".data", "codes.json"), "utf8"));

const nameOf = (id: string) => characters.find((c) => c.id === id)!.name;
const admin = characters.find((c) => c.isAdmin)!;
const SHOTS = path.join(__dirname, "..", "test-results", "screens");

/** Captura para revisión visual, cuando el contenido ha llegado y las animaciones han terminado. */
async function shot(page: Page, name: string, fullPage = true) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage });
}

async function openFighter(page: Page, id: string) {
  await page.getByRole("button", { name: new RegExp(`^${nameOf(id)},`) }).click();
}

async function loginAs(page: Page, id: string, code: string) {
  await page.goto("/");
  await openFighter(page, id);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.getByLabel("Tu código personal").fill(code);
  await page.getByRole("button", { name: "¡Entrar!" }).click();
}

async function device(browser: Browser, id: string, code = codes()[id]): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await loginAs(page, id, code);
  await expect(page.getByText("Has entrado como")).toBeVisible();
  return { ctx, page };
}

test.describe.configure({ mode: "serial" });

test("visitors browse every profile without logging in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(`0 de ${characters.length} participantes listos`)).toBeVisible();
  for (const c of characters) {
    await openFighter(page, c.id);
    await expect(page.getByRole("heading", { level: 2, name: c.name })).toBeVisible();
    if (c.tagline) await expect(page.getByText(c.tagline).first()).toBeVisible();
  }
  await expect(page.getByText("Pulsa tu foto para entrar")).toBeVisible();
});

test("on a phone, tapping a thumbnail shows that person on top with the login button in view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const c = characters.find((x) => !x.isAdmin)!;
  await openFighter(page, c.id);
  await expect(page.getByRole("heading", { level: 2, name: c.name })).toBeVisible();
  await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeInViewport();
});

test("a wrong code or another fighter's code is rejected and links nobody", async ({ page }) => {
  const all = codes();
  const other = characters.find((c) => c.id !== admin.id)!;
  await loginAs(page, admin.id, "0000-0000-0000-0000");
  await expect(page.getByText("Código incorrecto para este participante.")).toBeVisible();
  await page.getByLabel("Tu código personal").fill(all[other.id]);
  await page.getByRole("button", { name: "¡Entrar!" }).click();
  await expect(page.getByText("Código incorrecto para este participante.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(`0 de ${characters.length} participantes listos`)).toBeVisible();
});

test("full flow: link everyone, draw, reveal privately, deliver", async ({ browser }) => {
  // Vincula un dispositivo por participante: con 14 personas pasa del minuto por defecto.
  test.setTimeout(180_000);
  const [first, second] = characters.filter((c) => !c.isAdmin);

  // Un no-admin no ve el panel
  const firstDevice = await device(browser, first.id);
  await firstDevice.page.goto("/admin");
  await expect(firstDevice.page.getByText("Esta zona es solo para el organizador")).toBeVisible();
  await expect(firstDevice.page.getByRole("button", { name: "Generar sorteo" })).toHaveCount(0);

  // El admin no puede sortear aún
  const adminDevice = await device(browser, admin.id);
  await adminDevice.page.goto("/admin");
  await expect(adminDevice.page.getByRole("button", { name: "Generar sorteo" })).toBeDisabled();

  // Todos se vinculan (cada uno en su "móvil")
  const devices: Record<string, { ctx: BrowserContext; page: Page }> = {
    [first.id]: firstDevice,
    [admin.id]: adminDevice,
  };
  for (const c of characters) {
    if (!devices[c.id]) devices[c.id] = await device(browser, c.id);
  }
  await adminDevice.page.goto("/");
  await expect(
    adminDevice.page.getByText(`${characters.length} de ${characters.length} participantes listos`),
  ).toBeVisible();
  await shot(adminDevice.page, `home-1280`);

  // Sorteo
  await adminDevice.page.goto("/admin");
  await adminDevice.page.getByRole("button", { name: "Generar sorteo" }).click();
  await adminDevice.page.getByRole("button", { name: "Sí, ¡que empiece!" }).click();
  await expect(adminDevice.page.getByText(/Sorteo hecho el/)).toBeVisible();
  await adminDevice.page.reload();
  await expect(adminDevice.page.getByText(/Sorteo hecho el/)).toBeVisible();
  await expect(adminDevice.page.getByRole("button", { name: "Generar sorteo" })).toHaveCount(0);
  await expect(adminDevice.page.getByText(`0 de ${characters.length} han descubierto`)).toBeVisible();
  await shot(adminDevice.page, `admin-1280`);

  // Revelación de `first`
  const p1 = firstDevice.page;
  await p1.goto("/");
  await p1.getByRole("link", { name: "Descubrir a quién regalo" }).click();
  await expect(p1).toHaveURL(/\/revelar$/);
  await p1.getByRole("button", { name: "Descubrir a quién regalo" }).click();
  await expect(p1.getByText("Regalas a", { exact: true })).toBeVisible({ timeout: 15_000 });
  const targetName = (
    await p1
      .locator("p", { hasText: /^Regalas a$/ })
      .locator("xpath=following-sibling::p[1]")
      .innerText()
  ).trim();
  const target = characters.find((c) => c.name.toUpperCase() === targetName.toUpperCase() || c.name === targetName);
  expect(target, `destinatario «${targetName}»`).toBeDefined();
  expect(target!.id).not.toBe(first.id);
  await shot(p1, `reveal-1280`);

  // Tag privado en el selector, solo uno y solo para quien revela
  await p1.goto("/");
  const tagged = p1.getByRole("button", { name: /te ha tocado/ });
  await expect(tagged).toHaveCount(1);
  await expect(tagged).toHaveAccessibleName(new RegExp(`^${target!.name},`));
  await expect(
    devices[second.id].page
      .goto("/")
      .then(() => devices[second.id].page.getByRole("button", { name: /te ha tocado/ }).count()),
  ).resolves.toBe(0);

  // Mismo resultado desde otro dispositivo y tras recargar
  const phone2 = await device(browser, first.id);
  await phone2.page.goto("/revelar");
  await expect(phone2.page.getByText("Regalas a", { exact: true })).toBeVisible();
  await expect(
    phone2.page.locator("p", { hasText: /^Regalas a$/ }).locator("xpath=following-sibling::p[1]"),
  ).toHaveText(target!.name);
  await phone2.ctx.close();

  // Ninguna respuesta de la home de otro participante contiene la asignación de `first`
  const html = await (await devices[second.id].page.request.get("/")).text();
  expect(html).not.toContain(`"giftTargetId":"${target!.id}"`);

  // Cerrar sesión no desvincula
  await p1.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(p1.getByText("Pulsa tu foto para entrar")).toBeVisible();
  await expect(p1.getByRole("button", { name: new RegExp(`^${first.name},.*listo`) })).toBeVisible();

  // Regenerar el código de `second`: su sesión cae, el código viejo deja de valer y el nuevo funciona
  await adminDevice.page.goto("/admin");
  const row = adminDevice.page.getByTestId(`row-${second.id}`);
  await row.getByRole("button", { name: "Regenerar código" }).click();
  await row.getByRole("button", { name: "Confirmar" }).click();
  const newCode = (await adminDevice.page.getByTestId(`code-${second.id}`).innerText()).trim();
  expect(newCode).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);

  const p2 = devices[second.id].page;
  await p2.reload();
  await expect(p2.getByText("Pulsa tu foto para entrar")).toBeVisible();
  await loginAs(p2, second.id, codes()[second.id]);
  await expect(p2.getByText("Código incorrecto para este participante.")).toBeVisible();
  await loginAs(p2, second.id, newCode);
  await expect(p2.getByText("Has entrado como")).toBeVisible();

  // Entrega: el no-admin espera; el admin da la señal
  await p2.goto("/entrega");
  await expect(p2.getByText("Esperando la señal del organizador")).toBeVisible();
  await expect(p2.getByRole("button", { name: "¡A repartir!" })).toHaveCount(0);

  const pa = adminDevice.page;
  await pa.goto("/entrega");
  await shot(pa, `entrega-1280`, false);
  await pa.getByRole("button", { name: "¡A repartir!" }).click();
  await expect(pa.getByRole("status").filter({ hasText: "3" })).toBeVisible();
  await expect(pa.getByRole("heading", { name: /A repartir/ })).toBeVisible({ timeout: 6_000 });
  await shot(pa, `entrega-go-1280`, false);
  // La pantalla compartida no muestra asignaciones
  await expect(pa.getByText("Te ha tocado")).toHaveCount(0);

  // Capturas responsive
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
    [1920, 1080],
  ]) {
    await pa.setViewportSize({ width: w, height: h });
    await pa.goto("/");
    await expect(pa.getByText(/participantes listos/)).toBeVisible();
    await shot(pa, `home-${w}`);
    await pa.goto("/entrega");
    await shot(pa, `entrega-${w}`, false);
  }
  await p1.setViewportSize({ width: 390, height: 844 });
  await loginAs(p1, first.id, codes()[first.id]);
  await expect(p1.getByText("Has entrado como")).toBeVisible();
  await p1.goto("/revelar");
  await expect(p1.getByText("Regalas a", { exact: true })).toBeVisible();
  await shot(p1, `reveal-390`);

  for (const d of Object.values(devices)) await d.ctx.close();
});
