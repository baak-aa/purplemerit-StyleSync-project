const express = require("express");
const cors = require("cors");
const puppeteer = require("puppeteer");

const app = express();
const PORT = process.env.PORT || 4000;

const FALLBACK_TOKENS = {
  colors: {
    primary: "#2563eb",
    secondary: "#1e293b",
    accent: "#0f766e",
  },
  typography: {
    fontFamily: "Inter, sans-serif",
    baseSize: "16px",
  },
  spacing: {
    base: 8,
  },
};

app.use(cors());
app.use(express.json());

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const toHex = (color) => {
  if (!color || typeof color !== "string") {
    return null;
  }

  const normalized = color.trim().toLowerCase();

  if (normalized.startsWith("#")) {
    return normalized;
  }

  if (normalized === "transparent") {
    return null;
  }

  const match = normalized.match(
    /rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*([\d.]+))?\s*\)/
  );

  if (!match) {
    return null;
  }

  const [, r, g, b, a] = match;
  if (a !== undefined && Number(a) === 0) {
    return null;
  }

  const toTwoDigits = (num) => Number(num).toString(16).padStart(2, "0");
  return `#${toTwoDigits(r)}${toTwoDigits(g)}${toTwoDigits(b)}`;
};

const extractTokens = async (targetUrl) => {
  let browser;

  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(20000);
    await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 20000 });

    const result = await page.evaluate(() => {
      const allElements = Array.from(document.querySelectorAll("*")).slice(0, 300);
      const colorVotes = {};

      const captureColor = (value) => {
        if (!value) return;
        colorVotes[value] = (colorVotes[value] || 0) + 1;
      };

      const styleSources = [document.body, document.querySelector("main"), ...allElements].filter(
        Boolean
      );

      styleSources.forEach((el) => {
        const styles = window.getComputedStyle(el);
        captureColor(styles.color);
        captureColor(styles.backgroundColor);
        captureColor(styles.borderColor);
      });

      const rankedColors = Object.entries(colorVotes)
        .sort((a, b) => b[1] - a[1])
        .map(([color]) => color)
        .slice(0, 8);

      const bodyStyles = window.getComputedStyle(document.body);
      const mainCandidate = document.querySelector("main") || document.body;
      const mainStyles = window.getComputedStyle(mainCandidate);

      const spacingValues = [
        bodyStyles.marginTop,
        bodyStyles.marginBottom,
        bodyStyles.paddingTop,
        bodyStyles.paddingBottom,
        mainStyles.marginTop,
        mainStyles.marginBottom,
        mainStyles.paddingTop,
        mainStyles.paddingBottom,
      ]
        .map((v) => Number.parseFloat(v))
        .filter((v) => Number.isFinite(v) && v > 0);

      const spacingBase = spacingValues.length
        ? Math.max(4, Math.round(spacingValues.reduce((a, b) => a + b, 0) / spacingValues.length))
        : 8;

      return {
        colors: rankedColors,
        typography: {
          fontFamily: bodyStyles.fontFamily || "Inter, sans-serif",
          baseSize: bodyStyles.fontSize || "16px",
        },
        spacing: {
          base: spacingBase,
        },
      };
    });

    const hexPalette = result.colors.map(toHex).filter(Boolean);
    const deduped = [...new Set(hexPalette)];
    const [primary, secondary, accent] = deduped;

    return {
      colors: {
        primary: primary || FALLBACK_TOKENS.colors.primary,
        secondary: secondary || FALLBACK_TOKENS.colors.secondary,
        accent: accent || FALLBACK_TOKENS.colors.accent,
      },
      typography: {
        fontFamily: result.typography.fontFamily || FALLBACK_TOKENS.typography.fontFamily,
        baseSize: result.typography.baseSize || FALLBACK_TOKENS.typography.baseSize,
      },
      spacing: {
        base:
          typeof result.spacing.base === "number" && Number.isFinite(result.spacing.base)
            ? result.spacing.base
            : FALLBACK_TOKENS.spacing.base,
      },
    };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/analyze", async (req, res) => {
  const { url } = req.body || {};

  if (!url || !isValidHttpUrl(url)) {
    return res.status(400).json({ error: "Please provide a valid http/https URL." });
  }

  try {
    const tokens = await extractTokens(url);
    return res.json(tokens);
  } catch (error) {
    console.error("Analyze failed. Returning fallback tokens.", error.message);
    return res.json({
      ...FALLBACK_TOKENS,
      fallback: true,
      message: "Scraping failed, fallback tokens returned.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`StyleSync backend running on http://localhost:${PORT}`);
});
