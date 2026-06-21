import { NextRequest, NextResponse } from "next/server";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  BorderStyle,
  ShadingType,
  PageNumber,
  Footer,
  Header,
} from "docx";

export const runtime = "nodejs";

// ─── Shared style tokens ─────────────────────────────────────────────────────
const BLUE = "2A3FFF";
const AMBER = "E8954A";
const INK = "1B1B1E";
const GREY = "6B6B70";
const PAPER = "FAF9F6";
const LINE = "E4E1D8";

const PAGE_PROPS = {
  size: { width: 12240, height: 15840 }, // US Letter
  margin: { top: 1080, right: 1260, bottom: 1080, left: 1260 },
};

// ─── Helper: blank line ───────────────────────────────────────────────────────
function blank(space = 120): Paragraph {
  return new Paragraph({ spacing: { before: 0, after: space } });
}

// ─── Helper: labelled mono tag ────────────────────────────────────────────────
function sourceTag(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 0, after: 60 },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        font: "Courier New",
        size: 16,
        color: GREY,
        characterSpacing: 30,
      }),
    ],
  });
}

// ─── Helper: section heading ─────────────────────────────────────────────────
function sectionHeading(num: string, title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 0, after: 80 },
    children: [
      new TextRun({ text: `${num}  `, font: "Courier New", size: 20, color: BLUE }),
      new TextRun({ text: title, font: "Calibri", size: 24, bold: true, color: INK }),
    ],
  });
}

// ─── Helper: body text ───────────────────────────────────────────────────────
function bodyText(text: string, options: { italic?: boolean; color?: string } = {}): Paragraph {
  return new Paragraph({
    spacing: { before: 0, after: 100 },
    children: [
      new TextRun({
        text,
        font: "Calibri",
        size: 22,
        color: options.color ?? INK,
        italics: options.italic,
      }),
    ],
  });
}

// ─── Helper: red-lines box (left border) ──────────────────────────────────────
function redLinesPara(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 0, after: 100 },
    border: { left: { style: BorderStyle.THICK, size: 12, color: AMBER, space: 8 } },
    indent: { left: 180 },
    children: [new TextRun({ text, font: "Calibri", size: 22, color: INK })],
  });
}

// ─── Helper: tone word pill (using shading) ────────────────────────────────
function tonePill(word: string): Paragraph {
  return new Paragraph({
    spacing: { before: 40, after: 40 },
    shading: { type: ShadingType.SOLID, color: "EEF0FF" },
    indent: { left: 120, right: 120 },
    children: [
      new TextRun({
        text: word,
        font: "Courier New",
        size: 20,
        color: BLUE,
        bold: true,
      }),
    ],
  });
}

// ─── Helper: divider line ────────────────────────────────────────────────────
function divider(): Paragraph {
  return new Paragraph({
    spacing: { before: 240, after: 240 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE, space: 0 } },
    children: [],
  });
}

// ─── Helper: beat row ────────────────────────────────────────────────────────
function beatRow(
  num: number,
  visual: string,
  line: string
): Paragraph[] {
  const rows: Paragraph[] = [
    new Paragraph({
      spacing: { before: 160, after: 40 },
      children: [
        new TextRun({ text: `${num}.  `, font: "Courier New", size: 18, color: GREY }),
        new TextRun({ text: "VISUAL  ", font: "Courier New", size: 16, color: GREY, characterSpacing: 20 }),
        new TextRun({ text: visual, font: "Calibri", size: 22, color: GREY, italics: true }),
      ],
    }),
  ];
  if (line) {
    rows.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { before: 0, after: 120 },
        children: [
          new TextRun({ text: `"${line}"`, font: "Calibri", size: 22, bold: true, color: INK }),
        ],
      })
    );
  }
  return rows;
}

// ─── Document builder ────────────────────────────────────────────────────────
type CreativeBrief = {
  creativeObjective: string;
  human: string;
  heroLine: string;
  tone: { words: string[]; neverSays: string };
  visualDirection: string;
  formatNotes: string;
  redLines: string;
};

type Script = {
  hookLine: string;
  beats: { visual: string; line: string }[];
  caption: string;
  hashtags: string[];
  cta: string;
};

function buildBriefSections(cb: CreativeBrief): Paragraph[] {
  const rows: [string, string, string][] = [
    ["01", "Creative Objective", "from Campaign Objective"],
    ["02", "The Human", "from Target Audience"],
    ["03", "Hero Line", "from Key Message"],
    ["04", "Tone", "from Brand Voice"],
    ["05", "Visual Direction", "from Brand Guidelines"],
    ["06", "Format Notes", "from Deliverables"],
    ["07", "Red Lines", "from Constraints / Approvals"],
  ];

  const paras: Paragraph[] = [];

  rows.forEach(([num, title, source], i) => {
    paras.push(blank(80));
    paras.push(sourceTag(source));
    paras.push(sectionHeading(num, title));

    if (i === 3) {
      // Tone
      cb.tone.words.forEach((w) => paras.push(tonePill(w)));
      paras.push(blank(60));
      paras.push(
        new Paragraph({
          spacing: { before: 0, after: 100 },
          children: [
            new TextRun({ text: "Never says:  ", font: "Calibri", size: 22, bold: true, color: AMBER }),
            new TextRun({ text: cb.tone.neverSays, font: "Calibri", size: 22, color: INK, italics: true }),
          ],
        })
      );
    } else if (i === 6) {
      // Red lines
      paras.push(redLinesPara(cb.redLines));
    } else {
      const content = [cb.creativeObjective, cb.human, cb.heroLine, "", "", cb.formatNotes, ""][i];
      if (i === 2) {
        // Hero line — bold, larger
        paras.push(
          new Paragraph({
            spacing: { before: 0, after: 100 },
            children: [
              new TextRun({ text: `"${cb.heroLine}"`, font: "Calibri", size: 28, bold: true, color: INK }),
            ],
          })
        );
      } else if (i === 4) {
        paras.push(bodyText(cb.visualDirection));
      } else {
        paras.push(bodyText(content));
      }
    }

    if (i < rows.length - 1) paras.push(divider());
  });

  return paras;
}

function buildScriptSections(script: Script): Paragraph[] {
  const paras: Paragraph[] = [];

  // Hook
  paras.push(
    new Paragraph({
      shading: { type: ShadingType.SOLID, color: "FFF6EE" },
      spacing: { before: 0, after: 0 },
      border: { left: { style: BorderStyle.THICK, size: 16, color: AMBER, space: 8 } },
      indent: { left: 180 },
      children: [
        new TextRun({ text: "HOOK — first 2–3 seconds", font: "Courier New", size: 16, color: AMBER, characterSpacing: 20 }),
      ],
    })
  );
  paras.push(
    new Paragraph({
      shading: { type: ShadingType.SOLID, color: "FFF6EE" },
      border: { left: { style: BorderStyle.THICK, size: 16, color: AMBER, space: 8 } },
      indent: { left: 180 },
      spacing: { before: 0, after: 240 },
      children: [
        new TextRun({ text: `"${script.hookLine}"`, font: "Calibri", size: 28, bold: true, color: INK }),
      ],
    })
  );

  paras.push(blank(80));
  paras.push(sourceTag("Scene beats — shoot in order"));

  script.beats.forEach((beat, i) => {
    beatRow(i + 1, beat.visual, beat.line).forEach((p) => paras.push(p));
  });

  paras.push(divider());

  // Caption
  paras.push(sourceTag("Ready-to-post caption"));
  paras.push(sectionHeading("", "Caption"));
  paras.push(bodyText(script.caption));
  paras.push(blank(60));
  paras.push(
    new Paragraph({
      spacing: { before: 0, after: 100 },
      children: script.hashtags.map(
        (h, i) =>
          new TextRun({
            text: `#${h}${i < script.hashtags.length - 1 ? "   " : ""}`,
            font: "Courier New",
            size: 20,
            color: BLUE,
          })
      ),
    })
  );

  paras.push(divider());

  // CTA
  paras.push(sourceTag("Call to action"));
  paras.push(sectionHeading("", "CTA"));
  paras.push(
    new Paragraph({
      shading: { type: ShadingType.SOLID, color: "EEF0FF" },
      indent: { left: 180, right: 180 },
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({ text: script.cta, font: "Calibri", size: 22, bold: true, color: BLUE }),
      ],
    })
  );

  return paras;
}

// ─── Cover / title block ──────────────────────────────────────────────────────
function buildTitleBlock(title: string, subtitle: string): Paragraph[] {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return [
    new Paragraph({
      spacing: { before: 0, after: 60 },
      children: [
        new TextRun({ text: "BSocial", font: "Calibri", size: 36, bold: true, color: INK }),
        new TextRun({ text: "®", font: "Calibri", size: 24, color: BLUE, superScript: true }),
      ],
    }),
    new Paragraph({
      spacing: { before: 0, after: 280 },
      border: { bottom: { style: BorderStyle.THICK, size: 8, color: BLUE, space: 8 } },
      children: [
        new TextRun({ text: subtitle, font: "Courier New", size: 18, color: GREY, characterSpacing: 30 }),
      ],
    }),
    blank(200),
    new Paragraph({
      spacing: { before: 0, after: 80 },
      children: [
        new TextRun({ text: title, font: "Calibri", size: 48, bold: true, color: INK }),
      ],
    }),
    new Paragraph({
      spacing: { before: 0, after: 480 },
      children: [
        new TextRun({ text: `Generated ${dateStr}`, font: "Courier New", size: 18, color: GREY }),
      ],
    }),
  ];
}

// ─── Page section heading ─────────────────────────────────────────────────────
function pageSectionTitle(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 560, after: 280 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BLUE, space: 6 } },
    children: [
      new TextRun({ text, font: "Calibri", size: 36, bold: true, color: INK }),
    ],
  });
}

// ─── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { type, creativeBrief, script } = (await req.json()) as {
      type: "brief" | "script" | "all";
      creativeBrief?: CreativeBrief;
      script?: Script;
    };

    const children: Paragraph[] = [];
    let filename = "bsocial-output.docx";

    if (type === "brief" && creativeBrief) {
      children.push(...buildTitleBlock("Creative Brief", "BSOCIAL · BRIEF-TO-BRIEF CONVERTER"));
      children.push(...buildBriefSections(creativeBrief));
      filename = "creative-brief.docx";
    } else if (type === "script" && script) {
      children.push(...buildTitleBlock("Influencer Script", "BSOCIAL · BRIEF-TO-BRIEF CONVERTER"));
      children.push(...buildScriptSections(script));
      filename = "influencer-script.docx";
    } else if (type === "all" && creativeBrief && script) {
      children.push(...buildTitleBlock("Creative Pack", "BSOCIAL · BRIEF-TO-BRIEF CONVERTER"));
      children.push(pageSectionTitle("Part 1 — Creative Brief"));
      children.push(...buildBriefSections(creativeBrief));
      children.push(pageSectionTitle("Part 2 — Influencer Script"));
      children.push(...buildScriptSections(script));
      filename = "bsocial-creative-pack.docx";
    } else {
      return NextResponse.json({ error: "Nothing to export." }, { status: 400 });
    }

    const now = new Date();
    const footerText = `BSocial® — Generated ${now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: { font: "Calibri", size: 22, color: INK },
            paragraph: { spacing: { line: 320, lineRule: "auto" } },
          },
        },
      },
      sections: [
        {
          properties: { page: PAGE_PROPS },
          headers: {
            default: new Header({
              children: [
                new Paragraph({
                  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE, space: 4 } },
                  spacing: { before: 0, after: 160 },
                  children: [
                    new TextRun({ text: "BSocial", font: "Calibri", size: 20, bold: true, color: INK }),
                    new TextRun({ text: "®", font: "Calibri", size: 16, color: BLUE, superScript: true }),
                    new TextRun({ text: "  ·  Brief Converter", font: "Courier New", size: 16, color: GREY }),
                  ],
                }),
              ],
            }),
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  border: { top: { style: BorderStyle.SINGLE, size: 4, color: LINE, space: 4 } },
                  spacing: { before: 160, after: 0 },
                  children: [
                    new TextRun({ text: footerText + "  ·  ", font: "Courier New", size: 16, color: GREY }),
                    new TextRun({ children: [new PageNumber()], font: "Courier New", size: 16, color: GREY }),
                  ],
                }),
              ],
            }),
          },
          children,
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Export failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
