import { expect, test, type Page } from "@playwright/test";

interface LinkCheckIssue {
  href: string;
  reason: string;
}

function attachRuntimeGuards(page: Page) {
  const errors: string[] = [];

  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Ignore third-party network noise only if unrelated to first-party origin
      if (text.includes("127.0.0.1") || !text.includes("http")) {
        errors.push(`console.error: ${text}`);
      }
    }
  });

  page.on("response", (res) => {
    const url = res.url();
    if (url.startsWith("http://127.0.0.1:3015") && res.status() >= 400) {
      errors.push(`HTTP ${res.status()} on ${url}`);
    }
  });

  return errors;
}

async function passLockScreen(page: Page) {
  const bootSkip = page.getByRole("button", {
    name: /Click or press any key to skip/i,
  });
  if (await bootSkip.isVisible().catch(() => false)) {
    await bootSkip.click();
  }
  await expect(
    page.locator('div[role="dialog"][aria-label="Nafij OS starting up"]')
  ).toHaveCount(0, { timeout: 5000 });
}

async function auditAllAnchors(page: Page, scopeLabel: string) {
  const issues = await page.evaluate((): LinkCheckIssue[] => {
    const origin = window.location.origin;
    const found: LinkCheckIssue[] = [];
    const anchors = Array.from(document.querySelectorAll("a"));

    for (const a of anchors) {
      const rawHref = a.getAttribute("href");
      if (rawHref === null || rawHref.trim() === "" || rawHref.trim() === "#") {
        found.push({
          href: String(rawHref),
          reason: `Invalid href ("${String(rawHref)}") on link "${a.textContent?.trim() ?? ""}"`,
        });
        continue;
      }

      if (
        rawHref.startsWith("http://") ||
        rawHref.startsWith("https://")
      ) {
        const parsed = new URL(rawHref);
        if (parsed.origin !== origin) {
          const target = a.getAttribute("target");
          const rel = a.getAttribute("rel") ?? "";
          if (target !== "_blank") {
            found.push({
              href: rawHref,
              reason: `External link missing target="_blank"`,
            });
          }
          if (!rel.split(/\s+/).includes("noopener")) {
            found.push({
              href: rawHref,
              reason: `External link missing rel="noopener"`,
            });
          }
        }
      }
    }
    return found;
  });

  expect(issues, `Anchor audit failed on ${scopeLabel}`).toEqual([]);
}

test.describe("Desktop 1440x900 Smoke Suite", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("dock apps, window lifecycle, resume viewer, tabs, spotlight, contact & links", async ({
    page,
    context,
  }) => {
    const runtimeErrors = attachRuntimeGuards(page);

    await page.goto("/");
    await passLockScreen(page);

    const dock = page.getByRole("navigation", { name: "Application Dock" });
    await expect(dock).toBeVisible();

    // 1. Click every Dock icon and verify each window or external link
    const expectedTitles: Record<string, string> = {
      finder: "Finder",
      launchpad: "Services",
      notes: "About",
      messages: "Assistant",
      mail: "Contact",
      photos: "Projects",
      spotify: "Music",
      calendar: "Calendar",
      preview: "Client Quick View",
      terminal: "Terminal",
      settings: "Settings",
      trash: "Trash",
    };

    for (const [appId, title] of Object.entries(expectedTitles)) {
      await dock.locator(`[data-dock-app="${appId}"]`).click();
      const win = page.locator(`[data-os-window="true"][aria-label="${title}"]`);
      await expect(win).toBeVisible();
      await win.getByRole("button", { name: `Close ${title}` }).click();
      await expect(win).toHaveCount(0);
    }

    // LinkedIn external Dock item has target="_blank" and noopener
    const linkedinDockLink = dock.locator('a[data-dock-app="linkedin"]');
    await expect(linkedinDockLink).toHaveAttribute("target", "_blank");
    await expect(linkedinDockLink).toHaveAttribute("rel", /noopener/);

    // 2. Window open, minimize, restore, maximize, and close
    await dock.locator('[data-dock-app="finder"]').click();
    const finderWin = page.locator('[data-os-window="true"][aria-label="Finder"]');
    await expect(finderWin).toBeVisible();

    await finderWin.getByRole("button", { name: "Minimize Finder" }).click();
    await expect(finderWin).toHaveAttribute("aria-hidden", "true");

    // Restore from Dock
    await dock.locator('[data-dock-app="finder"]').click();
    await expect(finderWin).toHaveAttribute("aria-hidden", "false");
    await expect(finderWin).toBeVisible();

    // Maximize and verify expanded dimensions
    const beforeBox = await finderWin.boundingBox();
    await finderWin.getByRole("button", { name: "Maximize Finder" }).click();
    await page.waitForTimeout(350);
    const afterMaxBox = await finderWin.boundingBox();
    expect((afterMaxBox?.width ?? 0) > (beforeBox?.width ?? 0)).toBeTruthy();

    await finderWin.getByRole("button", { name: "Close Finder" }).click();
    await expect(finderWin).toHaveCount(0);

    // 3. Dismiss notification toast if it appeared over top-right icons, then double-click Desktop Resume.pdf
    const dismissToast = page.getByRole("button", { name: "Dismiss notification" });
    if (await dismissToast.isVisible().catch(() => false)) {
      await dismissToast.click();
    }
    const pagesBefore = context.pages().length;
    const desktopResume = page.getByRole("button", { name: /Resume\.pdf/i });
    await desktopResume.dblclick();

    const resumeWin = page.locator(
      '[data-os-window="true"][aria-label="Nafij-Islam-Resume.pdf"]'
    );
    await expect(resumeWin).toBeVisible();
    expect(context.pages().length).toBe(pagesBefore);

    const downloadLink = resumeWin.locator('a[download="Nafij-Islam-Resume.pdf"]');
    await expect(downloadLink).toHaveAttribute(
      "href",
      "/resume/Nafij-Islam-Resume.pdf"
    );
    await expect(resumeWin.getByText(/of \d+/)).toBeVisible();
    await resumeWin.getByRole("button", { name: /Close/i }).click();
    await expect(resumeWin).toHaveCount(0);

    // 4. Projects sidebar filters, Library, Favorites, Case Study detail & Back
    await dock.locator('[data-dock-app="photos"]').click();
    const projectsWin = page.locator('[data-os-window="true"][aria-label="Projects"]');
    await expect(projectsWin).toBeVisible();
    const portfolioNav = projectsWin.getByRole("navigation", {
      name: "Portfolio projects",
    });
    const libraryNav = projectsWin.getByRole("navigation", {
      name: "Photo library",
    });
    await portfolioNav.getByRole("button", { name: /Shopify/ }).click();
    await expect(projectsWin.getByText("Shopify Projects")).toBeVisible();
    await portfolioNav.getByRole("button", { name: /Bubble\.io/ }).click();
    await expect(projectsWin.getByText("Bubble.io Projects")).toBeVisible();
    await portfolioNav.getByRole("button", { name: /Next\.js/ }).click();
    await expect(projectsWin.getByText("Next.js Projects")).toBeVisible();
    await portfolioNav.getByRole("button", { name: /Flagship/ }).click();
    await expect(projectsWin.getByText("Flagship Projects")).toBeVisible();
    await libraryNav.getByRole("button", { name: /Library/ }).click();
    await expect(projectsWin.getByText("19 Photos").first()).toBeVisible();
    await libraryNav.getByRole("button", { name: /Favorites/ }).click();
    await expect(projectsWin.getByText("No favorites yet")).toBeVisible();
    await portfolioNav.getByRole("button", { name: /All Projects/ }).click();
    await projectsWin.getByText("Move Store").first().click();
    await expect(projectsWin.getByRole("button", { name: /Back to Projects/i })).toBeVisible();
    await projectsWin.getByRole("button", { name: /Back to Projects/i }).click();
    await projectsWin.getByRole("button", { name: "Close Projects" }).click();

    // 5. About notes sidebar switching
    await dock.locator('[data-dock-app="notes"]').click();
    const aboutWin = page.locator('[data-os-window="true"][aria-label="About"]');
    await expect(aboutWin).toBeVisible();
    for (const [label, expectedText] of [
      ["Skills summary", "Core proficiencies"],
      ["What I do", "Current engineering workflow"],
      ["Experience", "Softvence Agency"],
      ["Education", "HSC"],
      ["Hi I'm Nafij", "Engineering goals"],
    ] as const) {
      await aboutWin.getByRole("button", { name: new RegExp(label, "i") }).click();
      await expect(aboutWin.getByText(expectedText).first()).toBeVisible();
    }
    await aboutWin.getByRole("button", { name: "Close About" }).click();

    // 6. Settings tabs
    await dock.locator('[data-dock-app="settings"]').click();
    const settingsWin = page.locator('[data-os-window="true"][aria-label="Settings"]');
    await expect(settingsWin).toBeVisible();
    await settingsWin.getByRole("button", { name: "Skills" }).click();
    await expect(settingsWin.getByText("Technical Skills & Stack")).toBeVisible();
    await settingsWin.getByRole("button", { name: "Desktop & Dock" }).click();
    await expect(settingsWin.getByText("Dock Magnification")).toBeVisible();
    await settingsWin.getByRole("button", { name: "About This Portfolio" }).click();
    await expect(settingsWin.getByText("Architecture & tech stack")).toBeVisible();
    await settingsWin.getByRole("button", { name: "Appearance" }).click();
    await expect(settingsWin.getByText("Theme Mode")).toBeVisible();
    await settingsWin.getByRole("button", { name: "Close Settings" }).click();

    // 7. Calendar views & timezone switch
    await dock.locator('[data-dock-app="calendar"]').click();
    const calWin = page.locator('[data-os-window="true"][aria-label="Calendar"]');
    await expect(calWin).toBeVisible();
    for (const tabName of ["Day", "Week", "Year", "Month"] as const) {
      await calWin.getByRole("tab", { name: tabName }).click();
      await expect(calWin.getByRole("tab", { name: tabName })).toHaveAttribute(
        "aria-selected",
        "true"
      );
    }
    const tzSwitch = calWin.getByRole("switch");
    await tzSwitch.click();
    await expect(tzSwitch).toHaveAttribute("aria-checked", "true");
    await calWin.getByRole("button", { name: "Close Calendar" }).click();

    // 8. Spotlight via Ctrl+K -> "resume" -> Enter opens PDF Viewer
    await page.keyboard.press("Control+k");
    const spotlightInput = page.getByRole("combobox", { name: /Spotlight/i }).or(
      page.locator('[role="dialog"][aria-label="Spotlight Search"] input')
    );
    await expect(spotlightInput).toBeVisible();
    await spotlightInput.fill("resume");
    await page.waitForTimeout(100);
    await page.keyboard.press("Enter");
    await expect(
      page.locator('[data-os-window="true"][aria-label="Nafij-Islam-Resume.pdf"]')
    ).toBeVisible();

    // 9. Contact invalid form validation
    await dock.locator('[data-dock-app="mail"]').click();
    const mailWin = page.locator('[data-os-window="true"][aria-label="Contact"]');
    await expect(mailWin).toBeVisible();
    await mailWin.getByRole("button", { name: "Send" }).click();
    await expect(mailWin.getByRole("alert")).toContainText("Please enter your name");

    await mailWin.locator("#mail-name").fill("Alex Client");
    await mailWin.locator("#mail-email").fill("not-an-email");
    await mailWin.getByRole("button", { name: "Send" }).click();
    await expect(mailWin.getByRole("alert")).toContainText("valid email");

    // 10. Anchor audit across / and SSR routes + deep link /?open=resume
    await auditAllAnchors(page, "Desktop /");

    await page.goto("/?open=resume");
    await expect(
      page.locator('[data-os-window="true"][aria-label="Nafij-Islam-Resume.pdf"]')
    ).toBeVisible();

    for (const route of ["/about", "/projects", "/contact"]) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      await auditAllAnchors(page, route);
    }

    expect(runtimeErrors).toEqual([]);
  });
});

test.describe("Mobile 390x844 Smoke Suite", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("mobile iOS shell, page 1/2 swipe, tiles, analytics, PDF viewer & links", async ({
    page,
    context,
  }) => {
    const runtimeErrors = attachRuntimeGuards(page);

    await page.goto("/");
    await passLockScreen(page);

    const iosDock = page.getByRole("navigation", { name: "iOS Dock" });
    await expect(iosDock).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Application Dock" })
    ).toHaveCount(0);

    // Verify Hero widget, CTAs, 4 featured tiles, Search, and Dock fit in viewport with >=44px targets
    const essentialsMetrics = await page.evaluate(() => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const page1 = document.querySelector('section[aria-label="Essentials page"]');
      const hero = document.querySelector('[aria-label="Developer Hero"]');
      const dock = document.querySelector('nav[aria-label="iOS Dock"]');
      const targets = Array.from(
        document.querySelectorAll(
          'section[aria-label="Essentials page"] button, section[aria-label="Essentials page"] a, nav[aria-label="iOS Dock"] button, button[aria-label="Open Spotlight search"], [role="tablist"] button'
        )
      ).map((el) => {
        const r = el.getBoundingClientRect();
        return {
          label: el.getAttribute("aria-label") || el.textContent?.trim() || "",
          w: r.width,
          h: r.height,
          top: r.top,
          bottom: r.bottom,
          left: r.left,
          right: r.right,
        };
      });
      return {
        docOverflowX: document.documentElement.scrollWidth > vw,
        page1ScrollOverflowY: page1 ? page1.scrollHeight > page1.clientHeight + 2 : true,
        heroBottom: hero ? hero.getBoundingClientRect().bottom : 9999,
        dockBottom: dock ? dock.getBoundingClientRect().bottom : 9999,
        vh,
        minTargetW: Math.min(...targets.map((t) => t.w)),
        minTargetH: Math.min(...targets.map((t) => t.h)),
        outOfViewCount: targets.filter((t) => t.top < 0 || t.bottom > vh + 1 || t.left < -1 || t.right > vw + 1).length,
      };
    });

    expect(essentialsMetrics.docOverflowX).toBe(false);
    expect(essentialsMetrics.page1ScrollOverflowY).toBe(false);
    expect(essentialsMetrics.dockBottom).toBeLessThanOrEqual(essentialsMetrics.vh);
    expect(essentialsMetrics.minTargetW).toBeGreaterThanOrEqual(44);
    expect(essentialsMetrics.minTargetH).toBeGreaterThanOrEqual(44);
    expect(essentialsMetrics.outOfViewCount).toBe(0);

    // Hero CTA opens Contact & fires mobile_hero_cta event
    await page.getByRole("button", { name: "Hire me" }).click();
    const hireContactSheet = page.getByRole("dialog", { name: "Contact" });
    await expect(hireContactSheet).toBeVisible();
    await hireContactSheet.getByRole("button", { name: "Back to Home screen" }).click();

    // Open Resume on mobile -> full-screen inside same tab & fires mobile_tile_tap
    const pagesBefore = context.pages().length;
    await page.getByRole("button", { name: "Open Resume" }).click();
    const dialog = page.getByRole("dialog", { name: "Nafij-Islam-Resume.pdf" });
    await expect(dialog).toBeVisible();
    expect(context.pages().length).toBe(pagesBefore);
    await expect(
      dialog.locator('a[download="Nafij-Islam-Resume.pdf"]')
    ).toHaveAttribute("href", "/resume/Nafij-Islam-Resume.pdf");
    await expect(dialog.getByText(/of \d+/)).toBeVisible();
    await dialog.getByRole("button", { name: "Back to Home screen" }).click();
    await expect(dialog).toHaveCount(0);

    // Verify analytics events recorded
    const recordedEvents = await page.evaluate(() => window.__nafijAnalytics ?? []);
    expect(
      recordedEvents.some(
        (e) => e.event === "mobile_hero_cta" && e.payload.cta === "hire_me"
      )
    ).toBe(true);
    expect(
      recordedEvents.some(
        (e) => e.event === "mobile_tile_tap" && e.payload.tile_id === "resume"
      )
    ).toBe(true);

    // Swipe / switch to Page 2 and confirm Page Dots & Terminal mobile layout
    await page.getByRole("tab", { name: "Page 2: More apps" }).click();
    await expect(page.getByRole("tab", { name: "Page 2: More apps" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    const terminalBtn = page.getByRole("button", { name: "Open Terminal" });
    await expect(terminalBtn).toBeVisible();
    await terminalBtn.click();
    const terminalSheet = page.getByRole("dialog", { name: "Terminal" });
    await expect(terminalSheet).toBeVisible();
    await expect(
      terminalSheet.getByRole("button", { name: "projects" })
    ).toBeVisible();
    await terminalSheet.getByRole("button", { name: "Back to Home screen" }).click();

    // Switch back to Page 1 & test Projects dock + Library tab
    await page.getByRole("tab", { name: "Page 1: Essentials" }).click();
    await iosDock.getByRole("button", { name: "Open Projects" }).click();
    const projectsSheet = page.getByRole("dialog", { name: "Projects" });
    await expect(projectsSheet).toBeVisible();
    await projectsSheet.getByRole("button", { name: "Library" }).click();
    await expect(projectsSheet.getByText("19 Photos").first()).toBeVisible();
    await projectsSheet.getByRole("button", { name: "Back to Home screen" }).click();

    // Contact form validation on mobile
    await iosDock.getByRole("button", { name: "Open Contact" }).click();
    const contactSheet = page.getByRole("dialog", { name: "Contact" });
    await expect(contactSheet).toBeVisible();
    await contactSheet.getByRole("button", { name: "Send" }).click();
    await expect(contactSheet.getByRole("alert")).toContainText(
      "Please enter your name"
    );

    await auditAllAnchors(page, "Mobile /");
    expect(runtimeErrors).toEqual([]);
  });

  test("compact phone 360x640, 375x667 and landscape 667x375 fit without scrolling", async ({
    page,
  }) => {
    for (const vp of [
      { width: 375, height: 667 },
      { width: 360, height: 640 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/");
      await passLockScreen(page);

      const layout = await page.evaluate(() => {
        const vh = window.innerHeight;
        const vw = window.innerWidth;
        const hero = document.querySelector('[aria-label="Developer Hero"]');
        const viewBtn = Array.from(document.querySelectorAll("button")).find(
          (b) => b.textContent?.trim() === "View Projects"
        );
        const hireBtn = Array.from(document.querySelectorAll("button")).find(
          (b) => b.textContent?.trim() === "Hire me"
        );
        const dock = document.querySelector('nav[aria-label="iOS Dock"]');
        const tiles = Array.from(
          document.querySelectorAll('[aria-label="Featured sections"] button')
        );
        return {
          vh,
          vw,
          overflowX: document.documentElement.scrollWidth > vw,
          heroVisible: Boolean(hero && hero.getBoundingClientRect().bottom <= vh),
          buttonsVisible: Boolean(
            viewBtn &&
              hireBtn &&
              viewBtn.getBoundingClientRect().height >= 44 &&
              hireBtn.getBoundingClientRect().height >= 44
          ),
          tilesVisible:
            tiles.length === 4 &&
            tiles.every((t) => {
              const r = t.getBoundingClientRect();
              return r.bottom <= vh && r.height >= 44 && r.width >= 44;
            }),
          dockVisible: Boolean(dock && dock.getBoundingClientRect().bottom <= vh),
        };
      });

      expect(layout.overflowX, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
      expect(layout.heroVisible, `Hero fit at ${vp.width}x${vp.height}`).toBe(true);
      expect(layout.buttonsVisible, `Hero buttons >=44px at ${vp.width}x${vp.height}`).toBe(true);
      expect(layout.tilesVisible, `4 tiles fit at ${vp.width}x${vp.height}`).toBe(true);
      expect(layout.dockVisible, `Dock fit at ${vp.width}x${vp.height}`).toBe(true);
    }

    // Landscape 667x375
    await page.setViewportSize({ width: 667, height: 375 });
    const landscape = await page.evaluate(() => {
      const region = document.querySelector(
        '[aria-label="iOS Home Screen Landscape"]'
      );
      const dock = document.querySelector('nav[aria-label="iOS Dock"]');
      return {
        isLandscapeRegion: Boolean(region),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        dockBottom: dock ? dock.getBoundingClientRect().bottom : 999,
        vh: window.innerHeight,
      };
    });
    expect(landscape.isLandscapeRegion).toBe(true);
    expect(landscape.overflowX).toBe(false);
    expect(landscape.dockBottom).toBeLessThanOrEqual(landscape.vh);
  });
});
