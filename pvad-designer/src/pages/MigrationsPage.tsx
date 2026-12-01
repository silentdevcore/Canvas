import { displayDiagnosticCode } from '@/utils/presentation';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertTriangle, FiCheck, FiCheckCircle, FiCode, FiCopy, FiDownload, FiExternalLink, FiFileText, FiImage, FiLayout, FiPlay, FiPlus, FiRefreshCw, FiTrash2, FiUpload } from 'react-icons/fi';
import Editor, { DiffEditor, type OnMount } from '@monaco-editor/react';
import { pdfTabs, sheetTabs } from '@/components/Migrations/MigrationTabs';
import MigrationWorkspace from '@/components/Migrations/MigrationWorkspace';
import PdfTrustMigrationReport, { type PdfTrustMigrationResult } from '@/components/Migrations/PdfTrustMigrationReport';
import { blobToDataUrl, writePdfViewerHandoff } from '@/features/pdf-viewer/handoff';
import { consumeDocumentHandoff, documentHandoffKeys, readDocumentHandoff, writeDocumentHandoff } from '@/auth/documentHandoff';
import { recordMigrationHistory } from '@/features/migrations/migrationHistory';
import { base64ToBytes, type MigrationSourceHandoff } from '@/features/migrations/sourceHandoff';
import { DEFAULT_PAGE_SETTINGS, normalizePageSettings, useEditorStore, type Template } from '@/store';
import { designerDocumentationUrl } from '@/product/productMetadata';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { hasAnyDesignerPermission, migrationFrameworkAllowed, migrationProviderPermission } from '@/auth/designerPermissions';
import { transpileNutrientViewerTypeScript } from '@/features/pdf-viewer/nutrientTypeScript';
import { migrationCodeArtifact } from '@/features/migrations/artifacts';
import {
  acceptsMigrationFile,
  bytesToBase64,
  inferMigrationInput,
  migrationFileAccept,
  migrationFileExtensionsLabel,
  startsWithZipSignature,
  type MigrationInputContract,
} from '@/features/migrations/sourceFiles';

// Framework ids for the report → PVADE Designer flows (output is a design, not C# code).
const REPORT_ID = 'DevExpressReport';
const RDL_REPORT_ID = 'RdlReport';
const RPX_REPORT_ID = 'RpxReport';
const FRX_REPORT_ID = 'FrxReport';
const TRDX_REPORT_ID = 'TrdxReport';
const JRXML_REPORT_ID = 'JrxmlReport';
const ACTIVE_REPORTS_JS_ID = 'ActiveReportsJsReport';
const MRT_REPORT_ID = 'MrtReport';
interface Framework {
  id: string;
  providerFamily?: string;
  name: string;
  status: string;
  description: string;
  kind?: string; // "pdf" (default) | "spreadsheet"
  migrationKind?: string;
  requiredPermission?: string;
  aliases?: string[];
  supportsPreview?: boolean;
  hasExamples?: boolean;
  inputs?: MigrationInputContract[];
  maximumInputBytes?: number;
}

interface Diagnostic {
  code: string;
  severity: string;
  message: string;
  /** 1-based source line range the finding refers to; absent for whole-document findings. */
  line?: number | null;
  endLine?: number | null;
}

type SourceEditor = Parameters<OnMount>[0];
type MonacoApi = Parameters<OnMount>[1];
type DecorationCollection = ReturnType<SourceEditor['createDecorationsCollection']>;

const lineRangeOf = (diagnostic: Diagnostic) => diagnostic.line
  ? { start: diagnostic.line, end: Math.max(diagnostic.line, diagnostic.endLine ?? diagnostic.line) } : null;

const API_BASE = '/api/pvad/v1/migrations';

const SYNCFUSION_EXAMPLE = `using Syncfusion.Pdf;
using Syncfusion.Pdf.Graphics;

using var document = new PdfDocument();
var page = document.Pages.Add();
page.Graphics.DrawString(
    "Hello from Syncfusion",
    new PdfStandardFont(PdfFontFamily.Helvetica, 14),
    PdfBrushes.Black,
    40, 40);
document.Save("output.pdf");`;

const ITEXT7_EXAMPLE = `using iText.Kernel.Geom;
using iText.Kernel.Pdf;
using iText.Kernel.Pdf.Canvas;
using iText.Layout;
using iText.Layout.Element;
using iText.Layout.Properties;

using var writer = new PdfWriter(outputPath);
using var pdf = new PdfDocument(writer);
using var document = new Document(pdf, PageSize.A4);
document.SetMargins(72, 72, 72, 72);

document.ShowTextAligned(new Paragraph("Invoice #2024").SetFontSize(18), 72, 760, TextAlignment.LEFT);
document.ShowTextAligned(new Paragraph("Thank you for your order."), 72, 720, TextAlignment.LEFT);
document.ShowTextAligned(new Paragraph("Total: $150.00"), 400, 100, TextAlignment.LEFT);

var canvas = new PdfCanvas(pdf.GetFirstPage());
canvas.MoveTo(72, 700).LineTo(524, 700).Stroke();
canvas.Rectangle(72, 600, 452, 60).Fill();
canvas.BeginText();
canvas.MoveText(80, 630);
canvas.ShowText("Item Details");
canvas.EndText();

document.Close();`;

const APRYSE_EXAMPLE = `using pdftron;
using pdftron.PDF;
using pdftron.SDF;

// Initialise the Apryse SDK (not required by PVAD PDF output)
PDFNet.Initialize(licenseKey);

// Create a new PDF document with two pages
using var doc = new PDFDoc();

var page1 = doc.PageCreate(new Rect(0, 0, 612, 792));
doc.PagePushBack(page1);

var page2 = doc.PageCreate(new Rect(0, 0, 612, 792));
doc.PagePushBack(page2);

// Write text via ElementBuilder / ElementWriter
var builder = new ElementBuilder();
var writer  = new ElementWriter();

writer.Begin(page1);
var font = Font.Create(doc, Font.StandardType1Font.e_helvetica);
var element = builder.CreateTextBegin(font, 14);
writer.WriteElement(element);
element = builder.CreateTextRun("Hello from Apryse SDK");
element.SetTextMatrix(1, 0, 0, 1, 40, 740);
writer.WriteElement(element);
writer.WriteElement(builder.CreateTextEnd());
writer.End();

// Save with linearisation
doc.Save(outputPath, SDFDoc.SaveOptions.e_linearized);`;

const ASPOSE_EXAMPLE = `using Aspose.Pdf;
using Aspose.Pdf.Text;

var document = new Document();
var page = document.Pages.Add();

// Positioned heading via TextFragment + Position
var heading = new TextFragment("Invoice #1042");
heading.Position = new Position(40, 750);
heading.TextState.FontSize = 18;
page.Paragraphs.Add(heading);

// Simple paragraph text (no position — uses starter coordinates)
page.Paragraphs.Add(new TextFragment("Thank you for your order."));

// TextBuilder flow
var builder = new TextBuilder(page);
var note = new TextFragment("Payment due within 30 days.");
note.Position = new Position(40, 650);
builder.AppendText(note);

document.Save(outputPath);`;

const DSPDF_EXAMPLE = `using GrapeCity.Documents.Pdf;
using GrapeCity.Documents.Drawing;

var doc = new GcPdfDocument();
var page = doc.NewPage();
page.Graphics.DrawString("Invoice #2024", new TextFormat { FontSize = 18 }, new PointF(72, 72));
page.Graphics.DrawLine(pen, 72, 100, 540, 100);
page.Graphics.DrawString("Thank you for your order.", new TextFormat { FontSize = 12 }, new PointF(72, 130));
page.Graphics.DrawRectangle(pen, new RectangleF(72, 200, 468, 300));
page.Graphics.FillRectangle(brush, new RectangleF(72, 200, 468, 20));
doc.Save(outputPath);`;

const FOXIT_EXAMPLE = `using foxit;
using foxit.pdf;

Library.Initialize(licenseKey);
using var doc = new PDFDoc();
var page = doc.InsertPage(0, PageSize.e_SizeA4);
var graphics = page.GetGraphics();
graphics.DrawText("Invoice #2024", font18, 72, 72);
graphics.DrawLine(pen, 72, 100, 540, 100);
graphics.DrawText("Thank you for your order.", font12, 72, 130);
graphics.DrawRect(pen, 72, 200, 468, 300);
graphics.FillRect(brush, 72, 200, 468, 20);
page.GenerateContent();
doc.SaveAs(outputPath);`;

const DEVEXPRESS_EXAMPLE = `using DevExpress.Pdf;
using DevExpress.Drawing;

using var processor = new PdfDocumentProcessor();
processor.CreateEmptyDocument();
using var graphics = processor.CreateGraphics();

// Reusable fonts — the font size is recovered from the variable declaration.
var titleFont = new DXFont("Arial", 24);
var labelFont = new DXFont("Arial", 12);

// ---- Page 1: cover ----
// In DevExpress, draw calls come *before* RenderNewPage; the converter repositions
// them after AddPage() automatically.
graphics.DrawString("ACME Corporation", titleFont, DXBrushes.Black, 40, 760);
graphics.DrawString("Annual Invoice 2024", labelFont, DXBrushes.Blue, 40, 730);
graphics.DrawLine(new DXPen(DXColor.FromArgb(0, 102, 204), 2), 40, 715, 555, 715);
graphics.DrawString("Prepared for: Wile E. Coyote", labelFont, DXBrushes.Black, 40, 690);
graphics.DrawRectangle(DXPens.Red, 40, 600, 250, 70);
graphics.DrawRectangle(DXPens.Black, new RectangleF(320, 600, 200, 70));

processor.RenderNewPage(PdfPaperSize.A4, graphics);

// ---- Page 2: line items (second RenderNewPage reuses the page variable) ----
graphics.DrawString("Line Items", titleFont, DXBrushes.Black, 40, 760);
graphics.DrawLine(DXPens.Gray, 40, 740, 555, 740);
graphics.DrawString("1x Rocket Skates", labelFont, DXBrushes.Black, 40, 715);
graphics.DrawString("$199.00", labelFont, DXBrushes.Black, 460, 715);
graphics.DrawLine(DXPens.Gray, 40, 700, 555, 700);
graphics.DrawString("Total Due", titleFont, DXBrushes.Green, 40, 660);

processor.RenderNewPage(PdfPaperSize.A4, graphics);

// ---- Encrypt and save (maps to PVADE PdfSaveOptions.Encryption — see diagnostics) ----
var encryptionOptions = new PdfEncryptionOptions();
encryptionOptions.UserPasswordString = "open-sesame";
encryptionOptions.OwnerPasswordString = "admin";
var saveOptions = new PdfSaveOptions { EncryptionOptions = encryptionOptions };
processor.SaveDocument(outputPath, saveOptions);`;

const GEMBOX_EXAMPLE = `using GemBox.Pdf;
using GemBox.Pdf.Content;

ComponentInfo.SetLicense("FREE-LIMITED-KEY");

var doc = new PdfDocument();
var page = doc.Pages.Add();

page.Content.DrawText("Invoice #2024", new PdfPoint(72, 72));
page.Content.DrawText("Thank you for your order.", new PdfPoint(72, 130));
page.Content.DrawText("Total: $150.00", new PdfPoint(72, 160));

doc.Save(outputPath);`;

const SPIRE_EXAMPLE = `using Spire.Pdf;
using Spire.Pdf.Graphics;

var doc = new PdfDocument();
var page = doc.Pages.Add();

// Heading
page.Canvas.DrawString(
    "Invoice #2024",
    new PdfFont(PdfFontFamily.Helvetica, 18),
    PdfBrushes.Black,
    new PointF(72, 72));

// Separator line
page.Canvas.DrawLine(pen, 72, 110, 540, 110);

// Body text
page.Canvas.DrawString(
    "Thank you for your order.",
    new PdfFont(PdfFontFamily.Helvetica, 12),
    PdfBrushes.Black,
    new PointF(72, 140));

// Table outline and header fill
page.Canvas.DrawRectangle(pen, 72, 200, 468, 200);
page.Canvas.DrawRectangle(pen, new RectangleF(72, 200, 468, 24));

doc.SaveToFile(outputPath);`;

const PDFKITNET_EXAMPLE = `using PdfKitNet;

var doc = new Document();
var page = doc.NewPage();

page.DrawText("Invoice #2024", 72, 72);
page.DrawLine(72, 110, 540, 110);
page.DrawString("Thank you for your order.", 72, 140);
page.DrawRectangle(72, 200, 468, 200);

doc.Render(outputPath);`;

const LEADTOOLS_EXAMPLE = `using Leadtools.Pdf;

var doc = new PDFDocument();
var page = doc.AddPage();

page.DrawText("Invoice #2024", 72, 72);
page.DrawLine(72, 110, 540, 110);
page.DrawString("Thank you for your order.", 72, 140);
page.DrawRectangle(72, 200, 468, 200);

doc.Save(outputPath);`;

const ACTIVEPDF_EXAMPLE = `using activePDF.Toolkit;

var toolkit = new Toolkit();
var page = toolkit.AddPage();

toolkit.PrintText("Invoice #2024", 72, 72);
toolkit.DrawLine(72, 110, 540, 110);
toolkit.PrintText("Thank you for your order.", 72, 140);
toolkit.DrawRectangle(72, 200, 468, 200);

toolkit.Save(outputPath);`;

const PDFTOOLS_EXAMPLE = `using PdfTools;
using PdfTools.Pdf;

Sdk.Initialize(licenseKey);
using var input = File.OpenRead(inputPath);
using var document = Document.Open(input, null);

document.Save(outputPath);`;

const PDFTOOLS_TOOLBOX_EXAMPLE = `using PdfTools.Toolbox.Pdf;
using PdfTools.Toolbox.Pdf.Content;
using PdfTools.Toolbox.Pdf.Content.Text;

using var outStream = new FileStream(outPath, FileMode.CreateNew, FileAccess.ReadWrite);
using var outDoc = Document.Create(outStream, null, null);

var font = Font.CreateFromSystem(outDoc, "Arial", "Italic", true);
var outPage = Page.Create(outDoc, PageSize.A4);
using var gen = new ContentGenerator(outPage.Content, false);

var text = Text.Create(outDoc);
using var textGenerator = new TextGenerator(text, font, 20, null);
textGenerator.MoveTo(new Point { X = 72, Y = outPage.Size.Height - 72 });
textGenerator.ShowLine("Invoice #2024");
gen.PaintText(text);

outDoc.Pages.Add(outPage);`;

const IRONPDF_EXAMPLE = `using IronPdf;

var renderer = new ChromePdfRenderer();
renderer.RenderingOptions.MarginTop = 20;
renderer.RenderingOptions.MarginBottom = 20;
var pdf = renderer.RenderHtmlAsPdf(@"
  <h1>Invoice #2024</h1>
  <p>Thank you for your order.</p>
  <p>Total: $150.00</p>
");
pdf.SaveAs(outputPath);`;

const DEVEXPRESS_REPORT_EXAMPLE = `using DevExpress.XtraReports.UI;
using System.Drawing;

public partial class InvoiceReport : XtraReport
{
    private ReportHeaderBand ReportHeader;
    private DetailBand Detail;
    private XRLabel xrTitle;
    private XRLine xrRule;
    private XRLabel xrBody;

    private void InitializeComponent()
    {
        this.ReportHeader = new ReportHeaderBand();
        this.Detail = new DetailBand();
        this.xrTitle = new XRLabel();
        this.xrRule = new XRLine();
        this.xrBody = new XRLabel();

        this.ReportHeader.HeightF = 120F;
        this.Detail.HeightF = 400F;

        this.xrTitle.Text = "Invoice #2024-117";
        this.xrTitle.LocationF = new PointF(50F, 25F);
        this.xrTitle.SizeF = new SizeF(500F, 45F);
        this.xrTitle.Font = new Font("Tahoma", 22F, FontStyle.Bold);
        this.xrTitle.ForeColor = Color.FromArgb(0, 102, 204);
        this.xrTitle.TextAlignment = TextAlignment.MiddleLeft;

        this.xrRule.LocationF = new PointF(50F, 90F);
        this.xrRule.SizeF = new SizeF(500F, 3F);
        this.xrRule.ForeColor = Color.Gray;

        this.xrBody.Text = "Thank you for your business. Payment is due within 30 days.";
        this.xrBody.LocationF = new PointF(50F, 40F);
        this.xrBody.SizeF = new SizeF(500F, 30F);
        this.xrBody.Font = new Font("Tahoma", 11F);

        this.ReportHeader.Controls.AddRange(new XRControl[] { this.xrTitle, this.xrRule });
        this.Detail.Controls.AddRange(new XRControl[] { this.xrBody });
        this.Bands.AddRange(new Band[] { this.ReportHeader, this.Detail });
    }
}`;

const REPORT_FRAMEWORK: Framework = {
  id: REPORT_ID,
  name: 'DevExpress Reports',
  status: 'designer',
  description: 'Converts a DevExpress XtraReport — a C# class or a .repx XML layout — into an editable PVADE design (bands flattened, report units → points). Open the result in the visual designer.',
};

const RDL_REPORT_EXAMPLE = `<?xml version="1.0" encoding="utf-8"?>
<Report xmlns="http://schemas.microsoft.com/sqlserver/reporting/2016/01/reportdefinition" Name="Invoice">
  <Body>
    <ReportItems>
      <Textbox Name="customer">
        <Top>0in</Top><Left>1in</Left><Height>0.3in</Height><Width>3in</Width>
        <Paragraphs><Paragraph><TextRuns><TextRun><Value>=Fields!CustomerName.Value</Value></TextRun></TextRuns></Paragraph></Paragraphs>
      </Textbox>
      <Tablix Name="items">
        <Top>0.6in</Top><Left>1in</Left><Height>1in</Height><Width>4in</Width>
        <TablixBody>
          <TablixColumns>
            <TablixColumn><Width>2in</Width></TablixColumn>
            <TablixColumn><Width>2in</Width></TablixColumn>
          </TablixColumns>
          <TablixRows>
            <TablixRow><TablixCells>
              <TablixCell><CellContents><Textbox Name="h1"><Paragraphs><Paragraph><TextRuns><TextRun><Value>Item</Value></TextRun></TextRuns></Paragraph></Paragraphs></Textbox></CellContents></TablixCell>
              <TablixCell><CellContents><Textbox Name="h2"><Paragraphs><Paragraph><TextRuns><TextRun><Value>Total</Value></TextRun></TextRuns></Paragraph></Paragraphs></Textbox></CellContents></TablixCell>
            </TablixCells></TablixRow>
          </TablixRows>
        </TablixBody>
      </Tablix>
    </ReportItems>
    <Height>5in</Height>
  </Body>
  <Page>
    <PageHeader><Height>1in</Height><ReportItems>
      <Textbox Name="title">
        <Top>0.1in</Top><Left>1in</Left><Height>0.4in</Height><Width>5in</Width>
        <Paragraphs><Paragraph><Style><TextAlign>Center</TextAlign></Style><TextRuns><TextRun><Value>Invoice 2024</Value><Style><FontFamily>Arial</FontFamily><FontSize>20pt</FontSize><FontWeight>Bold</FontWeight><Color>#0066CC</Color></Style></TextRun></TextRuns></Paragraph></Paragraphs>
      </Textbox>
    </ReportItems></PageHeader>
    <PageFooter><Height>0.5in</Height><ReportItems>
      <Textbox Name="pageinfo">
        <Top>0.1in</Top><Left>4in</Left><Height>0.3in</Height><Width>1in</Width>
        <Paragraphs><Paragraph><TextRuns><TextRun><Value>Page 1</Value></TextRun></TextRuns></Paragraph></Paragraphs>
      </Textbox>
    </ReportItems></PageFooter>
    <PageHeight>11in</PageHeight>
    <PageWidth>8.5in</PageWidth>
    <LeftMargin>1in</LeftMargin>
    <RightMargin>1in</RightMargin>
    <TopMargin>1in</TopMargin>
    <BottomMargin>1in</BottomMargin>
  </Page>
</Report>`;

const RDL_REPORT_FRAMEWORK: Framework = {
  id: RDL_REPORT_ID,
  name: 'Syncfusion / RDL Reports',
  status: 'designer',
  description: 'Converts an RDL/RDLC report (SSRS, Syncfusion) into an editable PVADE design — items positioned absolutely, CSS lengths → points, tablix → table, page header/footer → shared elements. Open the result in the visual designer.',
};

const RPX_REPORT_EXAMPLE = `<?xml version="1.0" encoding="utf-8"?>
<Report Name="Invoice">
  <Sections>
    <PageHeader Name="PageHeader1" Height="1">
      <Controls>
        <Label Name="title" Left="1" Top="0.1" Width="5" Height="0.4" Text="Invoice 2024" Font-FamilyName="Arial" Font-Size="20" Font-Bold="True" Alignment="Center" ForeColor="0, 102, 204" />
      </Controls>
    </PageHeader>
    <Detail Name="Detail1" Height="2">
      <Controls>
        <TextBox Name="customer" Left="1" Top="0" Width="3" Height="0.3" DataField="CustomerName" />
        <Line Name="rule" X1="1" Y1="0.5" X2="6" Y2="0.5" LineWeight="2" LineColor="Gray" />
        <Barcode Name="sku" Left="1" Top="1" Width="2" Height="0.5" DataField="Sku" Style="Code128" />
      </Controls>
    </Detail>
    <PageFooter Name="PageFooter1" Height="0.5">
      <Controls>
        <Label Name="pageinfo" Left="5" Top="0.1" Width="1" Height="0.2" Text="Page 1" />
      </Controls>
    </PageFooter>
  </Sections>
</Report>`;

const RPX_REPORT_FRAMEWORK: Framework = {
  id: RPX_REPORT_ID,
  name: 'ActiveReports (.rpx)',
  status: 'designer',
  description: 'Converts a GrapeCity/MESCIUS ActiveReports section report (.rpx) into an editable PVADE design — banded sections flattened to absolute positions (inches → points), page header/footer → shared elements, DataField → binding. Open the result in the visual designer.',
};

const FRX_REPORT_EXAMPLE = `<?xml version="1.0" encoding="utf-8"?>
<Report ScriptLanguage="CSharp" ReportInfo.Name="Invoice">
  <Dictionary>
    <TableDataSource Name="Items"><Column Name="Name" DataType="System.String"/></TableDataSource>
  </Dictionary>
  <ReportPage Name="Page1">
    <ReportTitleBand Name="ReportTitle1" Top="0" Width="718.2" Height="37.8">
      <TextObject Name="title" Left="0" Top="0" Width="718.2" Height="37.8" Text="INVOICE" HorzAlign="Center" Font="Tahoma, 14pt, style=Bold" TextFill.Color="Blue" Fill.Color="WhiteSmoke"/>
    </ReportTitleBand>
    <DataBand Name="Data1" Top="64" Width="718.2" Height="40" DataSource="Items">
      <TextObject Name="name" Left="0" Top="0" Width="200" Height="20" Text="[Items.Name]" Font="Tahoma, 9pt"/>
      <LineObject Name="rule" Left="0" Top="22" Width="718.2" Height="0" Border.Color="Gray" Border.Width="2"/>
      <BarcodeObject Name="bc" Left="500" Top="0" Width="150" Height="40" Text="ABC-12345" Barcode="Code128"/>
    </DataBand>
    <PageFooterBand Name="PageFooter1" Top="120" Width="718.2" Height="20">
      <TextObject Name="pageinfo" Left="600" Top="0" Width="100" Height="20" Text="Page 1"/>
    </PageFooterBand>
  </ReportPage>
</Report>`;

const FRX_REPORT_FRAMEWORK: Framework = {
  id: FRX_REPORT_ID,
  name: 'FastReport (.frx)',
  status: 'designer',
  description: 'Converts a FastReport .NET report (.frx) into an editable PVADE design — banded layout flattened to absolute positions (pixels → points, page size in mm), page header/footer → shared elements, [Source.Column] → binding. Open the result in the visual designer.',
};

const TRDX_REPORT_EXAMPLE = `<?xml version="1.0" encoding="utf-8"?>
<Report Width="8.1in" Name="Invoice" xmlns="http://schemas.telerik.com/reporting/2012/3.6">
  <PageSettings><PaperKind>Letter</PaperKind><Margins Left="1in" Right="1in" Top="1in" Bottom="1in"/></PageSettings>
  <Items>
    <PageHeaderSection Height="0.5in" Name="pageHeaderSection1">
      <Items>
        <TextBox Width="3.5in" Height="0.3in" Left="0in" Top="0.1in" Value="INVOICE" Name="title" StyleName="Header">
          <Style TextAlign="Center" Color="0, 102, 204"/>
        </TextBox>
      </Items>
    </PageHeaderSection>
    <DetailSection Height="1in" Name="detailSection1">
      <Items>
        <TextBox Width="3in" Height="0.3in" Left="0in" Top="0in" Value="=Fields.CustomerName" Name="customer"/>
        <Barcode Width="2in" Height="0.5in" Left="0in" Top="0.4in" Value="ABC-12345" Type="Code128" Name="bc"/>
      </Items>
    </DetailSection>
    <PageFooterSection Height="0.4in" Name="pageFooterSection1">
      <Items>
        <TextBox Width="1in" Height="0.2in" Left="6in" Top="0in" Value="Page 1" Name="pageinfo"/>
      </Items>
    </PageFooterSection>
  </Items>
  <StyleSheet>
    <StyleRule>
      <Style><Font Name="Segoe UI" Size="20pt" Bold="True"/></Style>
      <Selectors><StyleSelector Type="ReportItemBase" StyleName="Header"/></Selectors>
    </StyleRule>
  </StyleSheet>
</Report>`;

const TRDX_REPORT_FRAMEWORK: Framework = {
  id: TRDX_REPORT_ID,
  name: 'Telerik Reporting (.trdx)',
  status: 'designer',
  description: 'Converts a Telerik Reporting report (.trdx) into an editable PVADE design — sections flattened to absolute positions (Unit strings → points), named StyleSheet styles resolved, page header/footer → shared elements, =Fields.X → binding. Open the result in the visual designer.',
};

const JRXML_REPORT_EXAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<jasperReport xmlns="http://jasperreports.sourceforge.net/jasperreports" name="Invoice"
    pageWidth="595" pageHeight="842" columnWidth="555" leftMargin="20" rightMargin="20" topMargin="20" bottomMargin="20">
  <style name="Header" forecolor="#0066CC"><font fontName="Arial" size="20" isBold="true"/></style>
  <field name="customerName" class="java.lang.String"/>
  <title>
    <band height="40">
      <staticText>
        <reportElement key="title" x="0" y="0" width="555" height="30" style="Header"/>
        <textElement textAlignment="Center"/>
        <text><![CDATA[INVOICE]]></text>
      </staticText>
    </band>
  </title>
  <detail>
    <band height="40">
      <textField>
        <reportElement key="customer" x="0" y="0" width="200" height="20"/>
        <textElement/>
        <textFieldExpression><![CDATA[$F{customerName}]]></textFieldExpression>
      </textField>
      <line>
        <reportElement key="rule" x="0" y="25" width="555" height="1" forecolor="#808080"/>
        <graphicElement><pen lineWidth="2"/></graphicElement>
      </line>
    </band>
  </detail>
  <pageFooter>
    <band height="20">
      <staticText><reportElement key="pageinfo" x="500" y="0" width="55" height="20"/><text><![CDATA[Page 1]]></text></staticText>
    </band>
  </pageFooter>
</jasperReport>`;

const JRXML_REPORT_FRAMEWORK: Framework = {
  id: JRXML_REPORT_ID,
  name: 'JasperReports (.jrxml)',
  status: 'designer',
  description: 'Converts a JasperReports / Jaspersoft Studio report (.jrxml) into an editable PVADE design — bands flattened to absolute positions (points, no scaling), named styles resolved, page header/footer → shared elements, $F{field} → binding. Open the result in the visual designer.',
};

const ACTIVE_REPORTS_JS_EXAMPLE = `{
  "reportType": "ActiveReportsJS",
  "name": "Invoice JS",
  "page": { "width": "8.5in", "height": "11in" },
  "body": {
    "reportItems": [
      {
        "type": "textbox",
        "name": "title",
        "left": "1in",
        "top": "0.5in",
        "width": "4in",
        "height": "0.4in",
        "value": "Invoice",
        "style": { "fontFamily": "Arial", "fontSize": 18, "bold": true, "textAlign": "Center", "color": "#0066CC" }
      },
      { "type": "textbox", "name": "customer", "left": 72, "top": 90, "width": 220, "height": 20, "value": "{Customers.Name}" },
      { "type": "line", "name": "rule", "left": 72, "top": 120, "width": 420, "height": 1, "style": { "color": "#808080", "strokeWidth": 2 } },
      {
        "type": "table",
        "name": "items",
        "left": 72,
        "top": 150,
        "width": 320,
        "height": 80,
        "columns": [{ "width": 180 }, { "width": 140 }],
        "rows": [["Item", "Amount"], ["Widget", "{Items.Amount}"]]
      }
    ]
  }
}`;

const ACTIVE_REPORTS_JS_FRAMEWORK: Framework = {
  id: ACTIVE_REPORTS_JS_ID,
  name: 'ActiveReports JS (.json)',
  status: 'designer',
  description: 'Converts marked ActiveReports JS JSON reports into editable PVADE designs — text, line, image, barcode and simple table items map directly; unknown regions become review placeholders.',
};

const MRT_REPORT_EXAMPLE = `<?xml version="1.0" encoding="utf-8"?>
<StiSerializer version="1.02" type="Net" application="StiReport">
  <ReportName>Invoice</ReportName>
  <Pages isList="true" count="1">
    <Page1 type="Page"><PaperSize>A4</PaperSize>
      <Components isList="true">
        <ReportTitleBand1 type="ReportTitleBand"><ClientRectangle>0,20,749,40</ClientRectangle>
          <Components isList="true">
            <Text1 type="Text"><ClientRectangle>0,0,749,40</ClientRectangle><Font>Arial,20,Bold,Point,False,0</Font>
              <HorAlignment>Center</HorAlignment><Text>INVOICE</Text><TextBrush>[0:102:204]</TextBrush><Name>Text1</Name></Text1>
          </Components><Name>ReportTitleBand1</Name>
        </ReportTitleBand1>
        <DataBand1 type="DataBand"><ClientRectangle>0,80,749,40</ClientRectangle>
          <Components isList="true">
            <Text2 type="Text"><ClientRectangle>0,0,300,20</ClientRectangle><Text>{Customers.CompanyName}</Text><Name>Text2</Name></Text2>
            <Line1 type="HorizontalLinePrimitive"><ClientRectangle>0,30,749,1</ClientRectangle><Color>[128:128:128]</Color><Name>Line1</Name></Line1>
          </Components><Name>DataBand1</Name>
        </DataBand1>
        <PageFooterBand1 type="PageFooterBand"><ClientRectangle>0,1071,749,20</ClientRectangle>
          <Components isList="true">
            <Text3 type="Text"><ClientRectangle>600,0,149,20</ClientRectangle><Text>{PageNofM}</Text><Name>Text3</Name></Text3>
          </Components><Name>PageFooterBand1</Name>
        </PageFooterBand1>
      </Components><Name>Page1</Name>
    </Page1>
  </Pages>
</StiSerializer>`;

const MRT_REPORT_FRAMEWORK: Framework = {
  id: MRT_REPORT_ID,
  name: 'Stimulsoft (.mrt)',
  status: 'designer',
  description: 'Converts a Stimulsoft Reports report (.mrt, StiSerializer XML) into an editable PVADE design — bands with explicit positions flattened (hundredths-inch → points), page header/footer → shared elements, {Source.Field} → binding. Open the result in the visual designer.',
};

// ── Spreadsheet code-migration examples (library C# → PVADE spreadsheet API) ──
const CLOSEDXML_SPREADSHEET_EXAMPLE = `using ClosedXML.Excel;

var workbook = new XLWorkbook();
var ws = workbook.Worksheets.Add("Sales");

ws.Cell("A1").Value = "Item";
ws.Cell("B1").Value = "Qty";
ws.Cell("C1").Value = "Price";
ws.Cell("A1").Style.Font.Bold = true;
ws.Cell("B1").Style.Font.Bold = true;
ws.Cell("C1").Style.Font.Bold = true;

ws.Cell("A2").Value = "Coffee";
ws.Cell("B2").Value = 3;
ws.Cell("C2").Value = 4.50;

ws.Cell("A3").Value = "Tea";
ws.Cell("B3").Value = 5;
ws.Cell("C3").Value = 2.75;

ws.Cell("B4").FormulaA1 = "SUM(B2:B3)";
ws.Cell("C4").Style.Fill.BackgroundColor = XLColor.Yellow;
ws.Cell("A4").Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Right;
ws.Column(1).Width = 20;

workbook.SaveAs("sales.xlsx");`;

const EPPLUS_SPREADSHEET_EXAMPLE = `using OfficeOpenXml;
using System.IO;

using var package = new ExcelPackage();
var ws = package.Workbook.Worksheets.Add("Sales");

ws.Cells["A1"].Value = "Sales Report";
ws.Cells["A1:C1"].Merge = true;
ws.Cells["A1"].Style.Font.Bold = true;
ws.Cells["A1"].Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;

ws.Cells["A2"].Value = "Item";
ws.Cells["B2"].Value = "Qty";
ws.Cells["C2"].Value = "Price";

ws.Cells["A3"].Value = "Coffee";
ws.Cells["B3"].Value = 3;
ws.Cells["C3"].Value = 4.50;

ws.Cells["A4"].Value = "Tea";
ws.Cells["B4"].Value = 5;
ws.Cells["C4"].Value = 2.75;

ws.Cells["B5"].Formula = "SUM(B3:B4)";
ws.Column(1).Width = 20;

package.SaveAs(new FileInfo("sales.xlsx"));`;

const GEMBOX_SPREADSHEET_EXAMPLE = `using GemBox.Spreadsheet;

SpreadsheetInfo.SetLicense("FREE-LIMITED-KEY");

var workbook = new ExcelFile();
var ws = workbook.Worksheets.Add("Sales");

ws.Cells["A1"].Value = "Item";
ws.Cells["B1"].Value = "Qty";
ws.Cells["A1"].Style.Font.Weight = ExcelFont.BoldWeight;
ws.Cells["B1"].Style.Font.Weight = ExcelFont.BoldWeight;
ws.Cells["A1"].Style.HorizontalAlignment = HorizontalAlignmentStyle.Center;

ws.Cells["A2"].Value = "Coffee";
ws.Cells["B2"].Value = 3;
ws.Cells["A3"].Value = "Tea";
ws.Cells["B3"].Value = 5;

ws.Cells["B4"].Formula = "=SUM(B2:B3)";

workbook.Save("sales.xlsx");`;

const ASPOSE_CELLS_EXAMPLE = `using Aspose.Cells;

var workbook = new Workbook();
var ws = workbook.Worksheets[0];
ws.Name = "Sales";

ws.Cells["A1"].PutValue("Item");
ws.Cells["B1"].PutValue("Qty");
ws.Cells["A2"].PutValue("Coffee");
ws.Cells["B2"].PutValue(3);
ws.Cells["A3"].PutValue("Tea");
ws.Cells["B3"].PutValue(5);

ws.Cells["B4"].Formula = "=SUM(B2:B3)";
ws.Cells.SetColumnWidth(0, 20);

workbook.Save("sales.xlsx");`;

const SPIRE_XLS_EXAMPLE = `using Spire.Xls;

var workbook = new Workbook();
var sheet = workbook.Worksheets[0];

sheet.Range["A1"].Text = "Item";
sheet.Range["B1"].Text = "Qty";
sheet.Range["A1"].Style.Font.IsBold = true;
sheet.Range["B1"].Style.Font.IsBold = true;

sheet.Range["A2"].Text = "Coffee";
sheet.Range["B2"].NumberValue = 3;
sheet.Range["A3"].Text = "Tea";
sheet.Range["B3"].NumberValue = 5;

sheet.Range["B4"].Formula = "=SUM(B2:B3)";
sheet.SetColumnWidth(1, 18);

workbook.SaveToFile("sales.xlsx", ExcelVersion.Version2013);`;

const SYNCFUSION_XLSIO_EXAMPLE = `using Syncfusion.XlsIO;

using ExcelEngine excelEngine = new ExcelEngine();
IApplication application = excelEngine.Excel;
IWorkbook workbook = application.Workbooks.Create(1);
IWorksheet worksheet = workbook.Worksheets[0];

worksheet.Range["A1"].Text = "Item";
worksheet.Range["B1"].Text = "Qty";
worksheet.Range["A1"].CellStyle.Font.Bold = true;
worksheet.Range["B1"].CellStyle.Font.Bold = true;

worksheet.Range["A2"].Text = "Coffee";
worksheet.Range["B2"].Number = 3;
worksheet.Range["A3"].Text = "Tea";
worksheet.Range["B3"].Number = 5;

worksheet.Range["B4"].Formula = "=SUM(B2:B3)";
worksheet.SetColumnWidth(1, 18);

workbook.SaveAs("sales.xlsx");`;

const NPOI_EXAMPLE = `using NPOI.XSSF.UserModel;
using NPOI.SS.UserModel;
using System.IO;

IWorkbook wb = new XSSFWorkbook();
ISheet sheet = wb.CreateSheet("Sales");

IRow header = sheet.CreateRow(0);
header.CreateCell(0).SetCellValue("Item");
header.CreateCell(1).SetCellValue("Qty");

IRow r1 = sheet.CreateRow(1);
r1.CreateCell(0).SetCellValue("Coffee");
r1.CreateCell(1).SetCellValue(3);

IRow r2 = sheet.CreateRow(2);
r2.CreateCell(0).SetCellValue("Tea");
r2.CreateCell(1).SetCellValue(5);

sheet.CreateRow(3).CreateCell(1).SetCellFormula("SUM(B1:B3)");

using (var fs = new FileStream("sales.xlsx", FileMode.Create))
    wb.Write(fs);`;

const SPREADSHEETLIGHT_EXAMPLE = `using SpreadsheetLight;

var doc = new SLDocument();

doc.SetCellValue("A1", "Item");
doc.SetCellValue("B1", "Qty");
doc.SetCellValue("A2", "Coffee");
doc.SetCellValue("B2", 3);
doc.SetCellValue("A3", "Tea");
doc.SetCellValue("B3", 5);
doc.SetCellValue("B4", "=SUM(B2:B3)");

doc.SaveAs("sales.xlsx");`;

const EXAMPLES: Record<string, string> = {
  [REPORT_ID]: DEVEXPRESS_REPORT_EXAMPLE,
  [RDL_REPORT_ID]: RDL_REPORT_EXAMPLE,
  [RPX_REPORT_ID]: RPX_REPORT_EXAMPLE,
  [FRX_REPORT_ID]: FRX_REPORT_EXAMPLE,
  [TRDX_REPORT_ID]: TRDX_REPORT_EXAMPLE,
  [JRXML_REPORT_ID]: JRXML_REPORT_EXAMPLE,
  [ACTIVE_REPORTS_JS_ID]: ACTIVE_REPORTS_JS_EXAMPLE,
  [MRT_REPORT_ID]: MRT_REPORT_EXAMPLE,
  Syncfusion: SYNCFUSION_EXAMPLE,
  iText7: ITEXT7_EXAMPLE,
  Apryse: APRYSE_EXAMPLE,
  Aspose: ASPOSE_EXAMPLE,
  DsPdf: DSPDF_EXAMPLE,
  Foxit: FOXIT_EXAMPLE,
  DevExpress: DEVEXPRESS_EXAMPLE,
  IronPdf: IRONPDF_EXAMPLE,
  Spire: SPIRE_EXAMPLE,
  GemBox: GEMBOX_EXAMPLE,
  PdfKitNet: PDFKITNET_EXAMPLE,
  Leadtools: LEADTOOLS_EXAMPLE,
  ActivePdf: ACTIVEPDF_EXAMPLE,
  PdfTools: PDFTOOLS_EXAMPLE,
  PdfToolsToolbox: PDFTOOLS_TOOLBOX_EXAMPLE,
  // Spreadsheet code migration
  ClosedXmlSpreadsheet: CLOSEDXML_SPREADSHEET_EXAMPLE,
  EpplusSpreadsheet: EPPLUS_SPREADSHEET_EXAMPLE,
  GemBoxSpreadsheet: GEMBOX_SPREADSHEET_EXAMPLE,
  AsposeCells: ASPOSE_CELLS_EXAMPLE,
  SpireXls: SPIRE_XLS_EXAMPLE,
  SyncfusionXlsIo: SYNCFUSION_XLSIO_EXAMPLE,
  Npoi: NPOI_EXAMPLE,
  SpreadsheetLight: SPREADSHEETLIGHT_EXAMPLE,
};

type ResultView = 'preview' | 'output' | 'compare' | 'diagnostics';

interface ResourceRow { id: string; key: string; value: string; fileName: string }

/** Image of a converted report as reported by the server (metadata.images). */
interface ReportImage {
  key: string;
  elementId: string;
  status: 'embedded' | 'provided' | 'external' | 'bound' | 'missing';
  reference?: string | null;
  providedBy?: string | null;
}

interface ConversionSummary {
  convertedCount: number;
  warningCount: number;
  errorCount: number;
  totalDiagnostics: number;
}

// The report-designer → PVADE design frameworks (output is an editable design, not C# code).
const DESIGNER_FRAMEWORKS: Framework[] = [
  REPORT_FRAMEWORK, RDL_REPORT_FRAMEWORK, RPX_REPORT_FRAMEWORK, FRX_REPORT_FRAMEWORK, TRDX_REPORT_FRAMEWORK, JRXML_REPORT_FRAMEWORK, ACTIVE_REPORTS_JS_FRAMEWORK, MRT_REPORT_FRAMEWORK,
];

type MigrationMode = 'code' | 'designer';

const MigrationsPage: React.FC<{ mode: MigrationMode; codeKind?: 'pdf' | 'spreadsheet' }> = ({ mode, codeKind }) => {
  const { t } = useTranslation('migrations');
  const { user } = useDesignerAuth();
  const isDesigner = mode === 'designer';
  // Code Migration sub-tab (PDF | Spreadsheet) is driven by the route (codeKind prop).
  const kindFilter: 'pdf' | 'spreadsheet' = codeKind ?? 'pdf';
  const [frameworks, setFrameworks] = useState<Framework[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [searchParams] = useSearchParams();
  const [reportDesign, setReportDesign] = useState<any | null>(null);
  const navigate = useNavigate();
  const setCurrentTemplate = useEditorStore(s => s.setCurrentTemplate);
  const updatePageSettings = useEditorStore(s => s.updatePageSettings);
  const [sourceCode, setSourceCode] = useState('');
  const [nutrientInputType, setNutrientInputType] = useState<'javascript' | 'typescript' | 'instantJson'>('instantJson');
  const [nutrientPdf, setNutrientPdf] = useState<File | null>(null);
  // Base64 of a binary/zip report package (.trdp, packaged .rdlx); when set, sent as sourceBase64.
  const [sourceBase64, setSourceBase64] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState('');
  // Image/resource overrides for report migration: resource key -> Base64 file content.
  const [resourceRows, setResourceRows] = useState<ResourceRow[]>([]);
  const [reportImages, setReportImages] = useState<ReportImage[]>([]);
  const [reconvertPending, setReconvertPending] = useState(false);
  const [resourceXml, setResourceXml] = useState('');
  const [resourceFileName, setResourceFileName] = useState('');
  const [jrxmlResourceMap, setJrxmlResourceMap] = useState<Record<string, string>>({});
  const [jrxmlResourceFileNames, setJrxmlResourceFileNames] = useState<string[]>([]);
  const [rpxResourceMap, setRpxResourceMap] = useState<Record<string, string>>({});
  const [rpxResourceFileNames, setRpxResourceFileNames] = useState<string[]>([]);
  const [pvadCode, setPvadCode] = useState('');
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [summary, setSummary] = useState<ConversionSummary | null>(null);
  const [pdfTrust, setPdfTrust] = useState<PdfTrustMigrationResult | null>(null);
  const [hasConverted, setHasConverted] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfDataUrl, setPdfDataUrl] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [convertedSource, setConvertedSource] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultView, setResultView] = useState<ResultView>('preview');
  const [splitPercent, setSplitPercent] = useState(50);
  const prevPdfUrl = useRef<string | null>(null);
  const handleConvertRef = useRef<() => Promise<void>>(async () => {});
  const dragState = useRef<{ startX: number; startPct: number } | null>(null);
  const splitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const requests = isDesigner
      ? [
          fetch(`${API_BASE}/catalog?domain=report&kind=designer`),
          fetch(`${API_BASE}/catalog?domain=pdf&kind=designer`),
        ]
      : [fetch(`${API_BASE}/catalog?domain=${kindFilter}&kind=code`)];
    Promise.all(requests)
      .then(async responses => {
        const failed = responses.find(response => !response.ok);
        if (failed) throw new Error(`HTTP ${failed.status}`);
        return Promise.all(responses.map(response => response.json()));
      })
      .then((results: Array<{ providers?: Array<any> }>) => setFrameworks(results.flatMap(data => data.providers ?? [])
        .filter(provider => provider.providerKey !== 'auto')
        .map(provider => ({
          id: provider.providerKey,
          providerFamily: provider.providerFamily,
          name: provider.displayName,
          status: provider.status,
          description: provider.description,
          kind: provider.domain,
          migrationKind: provider.kind,
          requiredPermission: provider.requiredPermission,
          aliases: provider.aliases ?? [],
          supportsPreview: provider.supportsPreview,
          hasExamples: provider.hasExamples,
          inputs: provider.inputs ?? [],
          maximumInputBytes: provider.maximumInputBytes ?? 10 * 1024 * 1024,
        }))))
      .catch(() => setError(t('errors.conversionFailed')));
    return () => { if (prevPdfUrl.current) URL.revokeObjectURL(prevPdfUrl.current); };
  }, [isDesigner, kindFilter, t]);

  const availableFrameworks = frameworks.filter(framework => {
    if (!framework.requiredPermission) return false;
    const legacyPermission = migrationProviderPermission(
      (framework.kind ?? kindFilter) as 'pdf' | 'spreadsheet' | 'report',
      framework.id,
    );
    return hasAnyDesignerPermission(user, [framework.requiredPermission, legacyPermission])
      // The account may be approved for single frameworks only.
      && migrationFrameworkAllowed(user, `migration.${framework.kind ?? kindFilter}.${framework.migrationKind ?? 'code'}`, framework.id);
  });
  const current = availableFrameworks.find(f => f.id === selectedId);
  const legacyFramework = DESIGNER_FRAMEWORKS.find(framework => current?.aliases?.includes(framework.id));
  const exampleKey = current?.aliases?.find(alias => EXAMPLES[alias]) ?? legacyFramework?.id ?? current?.id ?? '';

  const handleFrameworkChange = (id: string) => {
    setSelectedId(id);
    setSourceCode('');
    setNutrientPdf(null);
    setSourceBase64(null);
    setSourceFileName('');
    setResourceRows([]);
    setReportImages([]);
    setResourceXml('');
    setResourceFileName('');
    setJrxmlResourceMap({});
    setJrxmlResourceFileNames([]);
    setRpxResourceMap({});
    setRpxResourceFileNames([]);
    setPvadCode('');
    setDiagnostics([]);
    setSummary(null);
    setPdfTrust(null);
    setHasConverted(false);
    setPdfUrl(null);
    setPdfDataUrl(null);
    setError(null);
    setReportDesign(null);
    setConvertedSource(null);
    setDurationMs(null);
    setResultView('preview');
  };

  const loadSelectedExample = async () => {
    setSourceBase64(null);
    setSourceFileName('');
    if (isDesigner && selectedId === 'nutrient-viewer') {
      try {
        const response = await fetch('/api/pvad/v1/migrations/pdf/designer/nutrient-viewer/examples');
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail ?? body.title ?? `HTTP ${response.status}`);
        const example = body.examples?.find((item: any) => item.inputType === 'instantJson') ?? body.examples?.[0];
        setNutrientInputType(example?.inputType ?? 'instantJson');
        setSourceCode(example?.source ?? '');
        setError(null);
      } catch (exampleError) {
        setError(exampleError instanceof Error ? exampleError.message : t('viewerMigration.exampleFailed'));
      }
      return;
    }
    if (selectedId !== 'nutrient') {
      setSourceCode(EXAMPLES[exampleKey] ?? '');
      return;
    }

    try {
      const response = await fetch('/api/pvad/v1/migrations/pdf/code/nutrient/examples');
      const body = await response.json();
      if (!response.ok) throw new Error(body.detail ?? body.title ?? `HTTP ${response.status}`);
      setSourceCode(body.examples?.[0]?.source ?? '');
      setError(null);
    } catch (exampleError) {
      setError(exampleError instanceof Error ? exampleError.message : t('viewerMigration.exampleFailed'));
    }
  };

  // Keep the selected framework valid for the active Code sub-tab (PDF vs Spreadsheet).
  useEffect(() => {
    const visible = availableFrameworks;
    const requestedProvider = searchParams.get('provider');
    const requested = requestedProvider && visible.find(framework => framework.id === requestedProvider);
    if (requested && selectedId !== requested.id) handleFrameworkChange(requested.id);
    else if (visible.length > 0 && !visible.some(f => f.id === selectedId)) handleFrameworkChange(visible[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeKind, frameworks, searchParams]);

  // A source handed over from the Migration overview (drop zone or history) is loaded once its framework is selected.
  useEffect(() => {
    const handoff = readDocumentHandoff<MigrationSourceHandoff>(documentHandoffKeys.migrationSource);
    if (!handoff || !current || handoff.provider !== current.id) return;
    consumeDocumentHandoff(documentHandoffKeys.migrationSource);
    if (handoff.fileName && (handoff.base64 || handoff.text !== undefined)) {
      const bytes: BlobPart = handoff.base64 ? base64ToBytes(handoff.base64) : handoff.text ?? '';
      void readSourceFile(new File([bytes], handoff.fileName));
    } else if (handoff.text) {
      setSourceCode(handoff.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  const applyConvertResult = (data: { pvadCode?: string; diagnostics?: Diagnostic[]; summary?: ConversionSummary; pdfTrust?: PdfTrustMigrationResult | null }) => {
    const diags = data.diagnostics ?? [];
    setPvadCode(data.pvadCode ?? '');
    setDiagnostics(diags);
    setSummary(data.summary ?? null);
    setPdfTrust(data.pdfTrust ?? null);
    setHasConverted(true);
    setResultView('output');
  };

  const handleResourceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setResourceXml(await file.text());
      setResourceFileName(file.name);
      setError(null);
    } catch {
      setError(t('errors.couldNotReadFile', { fileName: file.name }));
    }
  };

  const handleSourceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await readSourceFile(file);
  };

  const readSourceFile = async (file: File) => {
    if (!current) return;

    const inputs = (current.inputs ?? []).filter(input => input.id !== 'pdf');
    if (!acceptsMigrationFile(file.name, inputs)) {
      setError(t('errors.unsupportedSourceFile', {
        fileName: file.name,
        framework: current.name,
        extensions: migrationFileExtensionsLabel(inputs),
      }));
      return;
    }
    const maximumInputBytes = current.maximumInputBytes ?? 10 * 1024 * 1024;
    if (file.size > maximumInputBytes) {
      setError(t('errors.sourceFileTooLarge', {
        fileName: file.name,
        size: Math.ceil(maximumInputBytes / (1024 * 1024)),
      }));
      return;
    }

    try {
      const input = inferMigrationInput(file.name, inputs);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const isBinaryPackage = !!input?.supportsBinary && startsWithZipSignature(bytes);
      if (isBinaryPackage || input?.supportsText === false) {
        setSourceBase64(bytesToBase64(bytes));
        setSourceCode(`/* ${file.name} (${bytes.length} bytes) */`);
      } else {
        setSourceCode(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        setSourceBase64(null);
      }
      if (selectedId === 'nutrient-viewer' && input?.id) {
        setNutrientInputType(input.id as 'javascript' | 'typescript' | 'instantJson');
      }
      setSourceFileName(file.name);
      setReportDesign(null);
      setHasConverted(false);
      setPdfUrl(null);
      setPdfDataUrl(null);
      setError(null);
    } catch {
      setError(t('errors.couldNotReadFile', { fileName: file.name }));
    }
  };

  const handleJrxmlResourceFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const jrxmlFiles = files.filter(file => file.name.toLowerCase().endsWith('.jrxml'));
    if (jrxmlFiles.length === 0) return;

    try {
      const entries = await Promise.all(
        jrxmlFiles.map(async file => [file.name, await file.text()] as const)
      );
      setJrxmlResourceMap(currentResources => ({
        ...currentResources,
        ...Object.fromEntries(entries),
      }));
      setJrxmlResourceFileNames(currentNames => {
        const names = new Set(currentNames);
        for (const file of jrxmlFiles) names.add(file.name);
        return Array.from(names).sort((a, b) => a.localeCompare(b));
      });
      setError(null);
    } catch {
      setError(t('errors.couldNotReadJrxml'));
    }
  };

  const handleRpxResourceFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const rpxFiles = files.filter(file => file.name.toLowerCase().endsWith('.rpx'));
    if (rpxFiles.length === 0) return;

    try {
      const entries = await Promise.all(
        rpxFiles.map(async file => [file.name, await file.text()] as const)
      );
      setRpxResourceMap(currentResources => ({
        ...currentResources,
        ...Object.fromEntries(entries),
      }));
      setRpxResourceFileNames(currentNames => {
        const names = new Set(currentNames);
        for (const file of rpxFiles) names.add(file.name);
        return Array.from(names).sort((a, b) => a.localeCompare(b));
      });
      setError(null);
    } catch {
      setError(t('errors.couldNotReadRpx'));
    }
  };

  const renderDesignerPreview = async (design: any) => {
    const response = await fetch('/api/templates/render-design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(design),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.details ?? body.error ?? `HTTP ${response.status}`);
    }
    const blob = await response.blob();
    if (prevPdfUrl.current) URL.revokeObjectURL(prevPdfUrl.current);
    const url = URL.createObjectURL(blob);
    prevPdfUrl.current = url;
    setPdfUrl(url);
    setPdfDataUrl(await blobToDataUrl(blob));
  };

  const handleConvert = async () => {
    if (!sourceCode.trim() && !sourceBase64) return;
    setConverting(true);
    setError(null);
    const started = performance.now();
    const source = sourceCode;
    const finish = (result: { summary?: ConversionSummary | null; diagnostics?: Diagnostic[] }) => {
      setConvertedSource(source);
      setDurationMs(Math.round(performance.now() - started));
      if (!current) return;
      const diagnosticsOf = (severity: string) => (result.diagnostics ?? []).filter(item => item.severity === severity).length;
      recordMigrationHistory(user.id, user.activeOrganizationId, {
        capability: `migration.${current.kind ?? kindFilter}.${current.migrationKind ?? 'code'}`,
        provider: current.id,
        providerName: current.name,
        fileName: sourceFileName || null,
        lines: sourceBase64 ? 0 : source.split('\n').length,
        converted: result.summary?.convertedCount ?? 0,
        review: result.summary?.warningCount ?? diagnosticsOf('Warning'),
        missing: result.summary?.errorCount ?? diagnosticsOf('Error'),
        source: sourceBase64 ? null : source,
      });
    };
    try {
      // Report (DevExpress XtraReport or RDL/RDLC) → PVADE design (JSON), opened in the visual designer.
      if (isDesigner) {
        if (selectedId === 'nutrient-viewer') {
          if (!nutrientPdf) throw new Error(t('viewerMigration.originalPdfRequired'));
          let transpiledSource: string | undefined;
          let compilerDiagnostics: string[] | undefined;
          if (nutrientInputType === 'typescript') {
            const transpiled = await transpileNutrientViewerTypeScript(sourceCode);
            transpiledSource = transpiled.outputText;
            compilerDiagnostics = transpiled.diagnostics;
          }
          const form = new FormData();
          form.append('pdf', nutrientPdf);
          form.append('inputType', nutrientInputType);
          form.append('source', sourceCode);
          if (sourceFileName) form.append('sourceName', sourceFileName);
          if (transpiledSource) form.append('transpiledSource', transpiledSource);
          if (compilerDiagnostics) form.append('compilerDiagnostics', JSON.stringify(compilerDiagnostics));
          const response = await fetch(`${API_BASE}/pdf/designer/nutrient-viewer/convert`, {
            method: 'POST',
            body: form,
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.detail ?? data.error ?? `HTTP ${response.status}`);
          const design = data.artifacts?.find((artifact: any) => artifact.id === 'design')?.content;
          if (!design) throw new Error(t('errors.conversionFailed'));
          const diags: Diagnostic[] = data.diagnostics ?? [];
          setReportDesign(design);
          setPvadCode(JSON.stringify(design, null, 2));
          setDiagnostics(diags);
          setSummary(data.summary ?? null);
          setPdfTrust(null);
          setHasConverted(true);
          await renderDesignerPreview(design);
          setResultView('preview');
          finish({ summary: data.summary, diagnostics: diags });
          return;
        }
        let resources: Record<string, string> = {};
        if (selectedId === 'jasperreports') resources = { ...resources, ...jrxmlResourceMap };
        if (selectedId === 'rpx') resources = { ...resources, ...rpxResourceMap };
        resources = {
          ...resources,
          ...Object.fromEntries(resourceRows
            .filter(row => row.key.trim() && row.value)
            .map(row => [row.key.trim(), row.value])),
        };
        const res = await fetch(`${API_BASE}/report/designer/${selectedId}/convert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inputType: 'report',
            source: sourceCode,
            sourceName: sourceFileName || undefined,
            sourceBase64: sourceBase64 ?? undefined,
            resources: Object.keys(resources).length > 0 ? resources : undefined,
            resourceXml: resourceXml.trim() ? resourceXml : undefined,
          }),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(e.detail ?? e.error ?? `HTTP ${res.status}`); }
        const data = await res.json();
        const diags: Diagnostic[] = data.diagnostics ?? [];
        const design = data.artifacts?.find((artifact: any) => artifact.id === 'design')?.content;
        setReportDesign(design);
        setPvadCode(JSON.stringify(design, null, 2));
        setDiagnostics(diags);
        setSummary(data.summary ?? null);
        setPdfTrust(null);
        setReportImages(Array.isArray(data.metadata?.images) ? data.metadata.images : []);
        setHasConverted(true);
        finish({ summary: data.summary, diagnostics: diags });
        try {
          await renderDesignerPreview(design);
          setResultView('preview');
        } catch (previewError) {
          setResultView('output');
          setError(previewError instanceof Error ? previewError.message : t('errors.previewFailed'));
        }
        return;
      }

      const domain = isSpreadsheetCode ? 'spreadsheet' : 'pdf';
      const res = await fetch(`${API_BASE}/${domain}/code/${selectedId}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputType: 'csharp', source: sourceCode }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail ?? e.error ?? `HTTP ${res.status}`); }
      const data = await res.json();
      const artifact = migrationCodeArtifact(data.artifacts, domain);
      if (!artifact) throw new Error(t('errors.conversionFailed'));
      applyConvertResult({
        pvadCode: artifact.content,
        diagnostics: data.diagnostics,
        summary: data.summary,
        pdfTrust: data.pdfTrust,
      });
      finish({ summary: data.summary, diagnostics: data.diagnostics });
      // The preview belongs to the same step: render it right away.
      try {
        const preview = await fetch(`${API_BASE}/${domain}/code/${selectedId}/preview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ inputType: 'csharp', source: sourceCode }),
        });
        if (!preview.ok) { const e = await preview.json().catch(() => ({})); throw new Error(e.detail ?? e.error ?? `HTTP ${preview.status}`); }
        const blob = await preview.blob();
        if (prevPdfUrl.current) URL.revokeObjectURL(prevPdfUrl.current);
        const url = URL.createObjectURL(blob);
        prevPdfUrl.current = url;
        setPdfUrl(url);
        setPdfDataUrl(domain === 'pdf' ? await blobToDataUrl(blob) : null);
        setResultView('preview');
      } catch (previewError) {
        setPdfUrl(null);
        setPdfDataUrl(null);
        setError(t('errors.previewOnlyFailed', { message: previewError instanceof Error ? previewError.message : '' }));
      }
    } catch (e: any) {
      setError(e.message ?? t('errors.conversionFailed'));
    } finally {
      setConverting(false);
    }
  };

  const handleOpenInDesigner = () => {
    if (!reportDesign) return;
    const pages = (reportDesign.pages ?? []).map((p: any) => ({ id: p.id, elements: p.elements ?? [] }));
    const importedPageSettings = reportDesign.pageSettings ?? {};
    const template: Template = {
      id: reportDesign.id ?? `report-design-${Date.now()}`,
      name: reportDesign.name ?? 'Imported report',
      category: reportDesign.category ?? 'imported',
      description: reportDesign.description ?? 'Imported from a report designer.',
      pages: pages.length ? pages : [{ id: 'page-1', elements: [] }],
      sharedElements: reportDesign.sharedElements ?? [],
      data: reportDesign.data ?? {},
    };
    const pageSettings = normalizePageSettings({
      ...importedPageSettings,
      width: importedPageSettings.width ?? DEFAULT_PAGE_SETTINGS.width,
      height: importedPageSettings.height ?? DEFAULT_PAGE_SETTINGS.height,
      orientation: importedPageSettings.orientation
        ?? ((importedPageSettings.width ?? 0) > (importedPageSettings.height ?? 0) ? 'landscape' : 'portrait'),
      unit: importedPageSettings.unit ?? 'pt',
      showMarginGuide: false,
    });

    writeDocumentHandoff(documentHandoffKeys.migration, {
      template,
      pageSettings,
    });
    setCurrentTemplate(template);
    updatePageSettings(pageSettings);
    navigate('/create?source=migration');
  };

  const handleCopy = async () => {
    if (!pvadCode) return;
    await navigator.clipboard.writeText(pvadCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!pvadCode) return;
    const blob = new Blob([pvadCode], { type: isDesigner ? 'application/json' : 'text/x-csharp' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isDesigner ? `${selectedId || 'migration'}-design.json` : 'migration.cs';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenPreviewInViewer = () => {
    if (!pdfDataUrl) return;
    writePdfViewerHandoff({
      dataUrl: pdfDataUrl,
      name: `${selectedId}-migration-preview.pdf`,
    });
    navigate('/pdf/viewer?handoff=session');
  };

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragState.current = { startX: e.clientX, startPct: splitPercent };
    const onMove = (ev: MouseEvent) => {
      if (!dragState.current || !splitRef.current) return;
      const containerWidth = splitRef.current.offsetWidth;
      const delta = ev.clientX - dragState.current.startX;
      const newPct = Math.min(80, Math.max(20, dragState.current.startPct + (delta / containerWidth) * 100));
      setSplitPercent(newPct);
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [splitPercent]);

  // Keep ref current so the Monaco command closure never goes stale
  handleConvertRef.current = handleConvert;

  // An image uploaded for a converted report is embedded by converting again right away.
  useEffect(() => {
    if (!reconvertPending || converting) return;
    setReconvertPending(false);
    void handleConvertRef.current();
  }, [reconvertPending, converting]);

  const sourceEditorRef = useRef<SourceEditor | null>(null);
  const monacoRef = useRef<MonacoApi | null>(null);
  const findingDecorations = useRef<DecorationCollection | null>(null);
  const focusDecoration = useRef<DecorationCollection | null>(null);
  const [focusedFinding, setFocusedFinding] = useState<number | null>(null);

  const handleSourceMount: OnMount = useCallback((editor, monaco) => {
    sourceEditorRef.current = editor;
    monacoRef.current = monaco;
    findingDecorations.current = editor.createDecorationsCollection();
    focusDecoration.current = editor.createDecorationsCollection();
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      void handleConvertRef.current();
    });
  }, []);

  // Findings can point into the source only while it is the converted text, not an edited copy or a binary package.
  const findingsMatchSource = hasConverted && convertedSource === sourceCode && !sourceBase64;

  useEffect(() => {
    const monaco = monacoRef.current;
    if (!findingDecorations.current || !monaco) return;
    if (!findingsMatchSource) {
      findingDecorations.current.clear();
      focusDecoration.current?.clear();
      setFocusedFinding(null);
      return;
    }
    findingDecorations.current.set(diagnostics.flatMap(diagnostic => {
      const range = lineRangeOf(diagnostic);
      if (!range) return [];
      const severity = diagnostic.severity.toLowerCase();
      return [{
        range: new monaco.Range(range.start, 1, range.end, 1),
        options: {
          isWholeLine: true,
          linesDecorationsClassName: `mgr-finding-bar mgr-finding-bar-${severity}`,
          hoverMessage: { value: `${displayDiagnosticCode(diagnostic.code)}: ${diagnostic.message}` },
        },
      }];
    }));
  }, [diagnostics, findingsMatchSource]);

  const showFindingInSource = (diagnostic: Diagnostic, index: number) => {
    const range = lineRangeOf(diagnostic);
    const editor = sourceEditorRef.current;
    const monaco = monacoRef.current;
    setFocusedFinding(index);
    if (!range || !editor || !monaco) return;
    const endColumn = editor.getModel()?.getLineMaxColumn(range.end) ?? 1;
    editor.revealLinesInCenter(range.start, range.end);
    editor.setSelection(new monaco.Range(range.start, 1, range.end, endColumn));
    focusDecoration.current?.set([{
      range: new monaco.Range(range.start, 1, range.end, 1),
      options: { isWholeLine: true, className: 'mgr-finding-focus' },
    }]);
    editor.focus();
  };

  // Whole-document findings first, then in source order.
  const orderedDiagnostics = diagnostics
    .map((diagnostic, index) => ({ diagnostic, index }))
    .sort((a, b) => (a.diagnostic.line ?? 0) - (b.diagnostic.line ?? 0) || a.index - b.index);

  const isSpreadsheetCode = !isDesigner && kindFilter === 'spreadsheet';
  const visibleFrameworks = availableFrameworks.filter(framework => framework.migrationKind !== 'viewer'
    && (isDesigner || (isSpreadsheetCode ? framework.kind === 'spreadsheet' : framework.kind !== 'spreadsheet')));
  const providerGroups = isDesigner
    ? [
        { id: 'report', label: t('workbench.reportDesigners'), items: visibleFrameworks.filter(framework => framework.kind === 'report') },
        { id: 'pdf', label: t('workbench.viewerWorkflows'), items: visibleFrameworks.filter(framework => framework.kind === 'pdf') },
      ]
    : [{ id: isSpreadsheetCode ? 'spreadsheet' : 'pdf', label: t(isSpreadsheetCode ? 'workbench.spreadsheetFrameworks' : 'workbench.pdfFrameworks'), items: visibleFrameworks }];
  const workspaceTabs = isSpreadsheetCode
    ? sheetTabs('code', t)
    : isDesigner
      ? pdfTabs('designer', t)
      : pdfTabs('code', t);

  const sourceReady = !!(sourceCode.trim() || sourceBase64);
  const stale = hasConverted && convertedSource !== null && convertedSource !== sourceCode;
  const step = !sourceReady ? 1 : !hasConverted || stale ? 2 : 3;
  const lineCount = sourceCode ? sourceCode.split('\n').length : 0;
  const warningCount = summary?.warningCount ?? diagnostics.filter(d => d.severity === 'Warning').length;
  const errorCount = summary?.errorCount ?? diagnostics.filter(d => d.severity === 'Error').length;
  const resultViews: ResultView[] = isDesigner ? ['preview', 'output', 'diagnostics'] : ['preview', 'output', 'compare', 'diagnostics'];
  const sourceInputs = (current?.inputs ?? []).filter(input => input.id !== 'pdf');
  const updateResourceRow = (id: string, change: Partial<ResourceRow>) =>
    setResourceRows(rows => rows.map(row => row.id === id ? { ...row, ...change } : row));
  const readResourceFile = async (id: string, file: File | undefined) => {
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      updateResourceRow(id, { value: bytesToBase64(bytes), fileName: file.name });
    } catch {
      setError(t('errors.couldNotReadFile', { fileName: file.name }));
    }
  };
  const uploadReportImage = async (key: string, file: File | undefined) => {
    if (!file) return;
    try {
      const value = bytesToBase64(new Uint8Array(await file.arrayBuffer()));
      setResourceRows(rows => rows.some(row => row.key === key)
        ? rows.map(row => row.key === key ? { ...row, value, fileName: file.name } : row)
        : [...rows, { id: `resource-${Date.now()}-${rows.length}`, key, value, fileName: file.name }]);
      if (hasConverted) setReconvertPending(true);
    } catch {
      setError(t('errors.couldNotReadFile', { fileName: file.name }));
    }
  };
  const imageKeys = new Set(reportImages.map(image => image.key));
  const extraResourceRows = resourceRows.filter(row => !imageKeys.has(row.key));
  const missingImages = reportImages.filter(image => image.status === 'missing' || image.status === 'external').length;

  const editorOptions = {
    minimap: { enabled: false }, scrollBeyondLastLine: false, fontSize: 13, wordWrap: 'on' as const,
    renderWhitespace: 'none' as const, padding: { top: 8, bottom: 8 },
  };

  return (
    <MigrationWorkspace tabs={workspaceTabs}>
      <main className="mgr-main">
        <div className="mgr-heading">
          <div className="mgr-heading-left">
            {isDesigner ? <FiLayout className="mgr-heading-icon" /> : <FiCode className="mgr-heading-icon" />}
            <div>
              <h1>{isDesigner ? t('heading.designer') : isSpreadsheetCode ? t('heading.spreadsheetCode') : t('heading.pdfCode')}</h1>
              <p>
                {isDesigner
                  ? t('heading.designerDescription')
                  : isSpreadsheetCode
                    ? t('heading.spreadsheetCodeDescription')
                    : t('heading.pdfCodeDescription')}
              </p>
            </div>
          </div>
          <ol className="mgr-steps" aria-label={t('workbench.steps.label')}>
            {(['source', 'convert', 'review'] as const).map((name, index) => {
              const number = index + 1;
              const state = number < step ? 'done' : number === step ? 'current' : 'todo';
              return (
                <li key={name} className={`mgr-step-item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
                  <span className="mgr-step-dot">{state === 'done' ? <FiCheck aria-hidden="true" /> : number}</span>
                  {t(`workbench.steps.${name}`)}
                </li>
              );
            })}
          </ol>
          <button className="mgr-btn" onClick={() => navigate(isSpreadsheetCode ? '/spreadsheet/migrations' : '/pdf/migrations')} title={t('backToMigrationsTitle')}>
            {t('backToMigrations')}
          </button>
        </div>

        {error && (
          <div className="mgr-error" role="alert">{error}</div>
        )}

        <div className="mgr-workbench">
          <div className="mgr-split" ref={splitRef}>
          <div
            className={`mgr-pane mgr-source-pane${dragOver ? ' is-drop-target' : ''}`}
            style={{ width: `${splitPercent}%` }}
            onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragOver(true); } }}
            onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOver(false); }}
            onDrop={event => {
              event.preventDefault();
              setDragOver(false);
              const file = event.dataTransfer.files?.[0];
              if (file) void readSourceFile(file);
            }}
          >
            <div className="mgr-pane-header">
              <div className="mgr-pane-title">
                <label htmlFor="mgr-framework"><strong>{t('workbench.source')}</strong></label>
                <select
                  id="mgr-framework"
                  className="mgr-framework-select"
                  value={selectedId}
                  onChange={event => handleFrameworkChange(event.target.value)}
                  disabled={visibleFrameworks.length === 0}
                >
                  {visibleFrameworks.length === 0 && <option value="">{t('workbench.noProviders')}</option>}
                  {providerGroups.map(group => group.items.length > 0 && (
                    <optgroup key={group.id} label={group.label}>
                      {group.items.map(framework => (
                        <option key={framework.id} value={framework.id} data-provider-id={framework.id}>
                          {framework.name}{framework.status !== 'full' ? ` · ${t(`status.${framework.status}`, { defaultValue: framework.status })}` : ''}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="mgr-pane-header-actions">
                <label className="mgr-icon-btn" htmlFor="mgr-source-file" title={t('resources.supportedSourceFiles', { extensions: migrationFileExtensionsLabel(sourceInputs) })}>
                  <FiUpload /> {t('workbench.chooseFile')}
                </label>
                <input
                  id="mgr-source-file"
                  className="mgr-hidden-input"
                  type="file"
                  accept={migrationFileAccept(sourceInputs)}
                  onChange={handleSourceFileChange}
                />
                {(EXAMPLES[exampleKey] || current?.hasExamples) && (
                  <button className="mgr-icon-btn mgr-example-btn" onClick={loadSelectedExample} title={t('loadExampleTitle', { name: current?.name ?? selectedId })}>
                    <FiPlay /> {t('loadExample')}
                  </button>
                )}
              </div>
            </div>
            <div className="mgr-editor-wrapper">
              <Editor
                language={isDesigner && selectedId === 'nutrient-viewer'
                  ? nutrientInputType === 'instantJson' ? 'json' : nutrientInputType
                  : !isDesigner || selectedId === 'devexpress-report' ? 'csharp'
                    : selectedId === 'activereports-js' ? 'json' : 'xml'}
                value={sourceCode}
                onChange={v => { setSourceCode(v ?? ''); if (sourceBase64) { setSourceBase64(null); setSourceFileName(''); } }}
                onMount={handleSourceMount}
                options={{ ...editorOptions, lineNumbers: 'on' }}
                height="100%"
              />
              {!sourceReady && (
                <div className="mgr-source-empty">
                  <FiUpload size={26} aria-hidden="true" />
                  <strong>{t('workbench.emptyTitle')}</strong>
                  <span>{t('resources.supportedSourceFiles', { extensions: migrationFileExtensionsLabel(sourceInputs) })}</span>
                </div>
              )}
              {dragOver && <div className="mgr-drop-overlay">{t('workbench.dropHere')}</div>}
            </div>
            {isDesigner && selectedId === 'nutrient-viewer' && (
              <div className="mgr-resource-panel">
                <div className="mgr-resource-row">
                  <label htmlFor="mgr-nutrient-input-type">{t('viewerMigration.inputType')}</label>
                  <select
                    id="mgr-nutrient-input-type"
                    value={nutrientInputType}
                    onChange={event => {
                      setNutrientInputType(event.target.value as 'javascript' | 'typescript' | 'instantJson');
                      setSourceCode('');
                      setSourceBase64(null);
                      setSourceFileName('');
                      setReportDesign(null);
                      setHasConverted(false);
                      setPdfUrl(null);
                      setPdfDataUrl(null);
                    }}
                  >
                    <option value="instantJson">{t('viewerMigration.instantJson')}</option>
                    <option value="javascript">{t('viewerMigration.javascript')}</option>
                    <option value="typescript">{t('viewerMigration.typescript')}</option>
                  </select>
                </div>
                <div className="mgr-resource-row">
                  <span>{t('viewerMigration.originalPdf')}</span>
                  <span className="mgr-resource-value">{nutrientPdf?.name ?? t('viewerMigration.noOriginalPdf')}</span>
                  <label className="mgr-file-btn" htmlFor="mgr-nutrient-pdf">
                    <FiUpload /> {t('viewerMigration.selectOriginalPdf')}
                  </label>
                  <input
                    id="mgr-nutrient-pdf"
                    className="mgr-hidden-input"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={event => {
                      setNutrientPdf(event.target.files?.[0] ?? null);
                      setReportDesign(null);
                      setHasConverted(false);
                    }}
                  />
                </div>
                <small>{t('viewerMigration.designerMigrationHint')}</small>
              </div>
            )}
            {isDesigner && selectedId !== 'nutrient-viewer' && (
              <div className="mgr-resource-panel">
                <div className="mgr-resource-title">
                  <strong>{t('resources.listHeader')}</strong>
                  {missingImages > 0 && <span className="mgr-image-missing-count">{t('images.missingCount', { count: missingImages })}</span>}
                  <button
                    type="button"
                    className="mgr-link-btn"
                    onClick={() => setResourceRows(rows => [...rows, { id: `resource-${Date.now()}-${rows.length}`, key: '', value: '', fileName: '' }])}
                  >
                    <FiPlus aria-hidden="true" /> {t('resources.addResource')}
                  </button>
                </div>
                {reportImages.length > 0 && (
                  <ul className="mgr-image-items" aria-label={t('images.label')}>
                    {reportImages.map(image => {
                      const uploaded = resourceRows.find(row => row.key === image.key);
                      const needsFile = image.status === 'missing' || image.status === 'external';
                      const inputId = `mgr-image-${image.elementId}`;
                      return (
                        <li key={image.elementId} className={`is-${image.status}`}>
                          <FiImage aria-hidden="true" />
                          <strong>{image.key}</strong>
                          {(() => {
                            const status = image.status === 'provided'
                              ? t('images.provided', { name: uploaded?.fileName ?? image.providedBy ?? '' })
                              : needsFile && uploaded
                                ? t('images.pending', { name: uploaded.fileName })
                                : t(`images.${image.status}`, { reference: image.reference ?? '' });
                            return <span className="mgr-image-status" title={status}>{status}</span>;
                          })()}
                          {(needsFile || image.status === 'provided') && (
                            <>
                              <label className="mgr-file-btn" htmlFor={inputId}>
                                <FiUpload /> {needsFile && !uploaded ? t('images.upload') : t('resources.replace')}
                              </label>
                              <input
                                id={inputId}
                                className="mgr-hidden-input"
                                type="file"
                                accept="image/*"
                                aria-label={t('images.uploadFor', { name: image.key })}
                                onChange={event => { void uploadReportImage(image.key, event.target.files?.[0]); event.target.value = ''; }}
                              />
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {reportImages.length === 0 && extraResourceRows.length === 0 && (
                  <small>{hasConverted ? t('images.none') : t('resources.listHint')}</small>
                )}
                {extraResourceRows.length > 0 && (
                  <ul className="mgr-resource-items" aria-label={t('resources.listHeader')}>
                    {extraResourceRows.map((row, index) => (
                      <li key={row.id}>
                        <FiImage aria-hidden="true" />
                        <input
                          aria-label={t('resources.key', { number: index + 1 })}
                          value={row.key}
                          placeholder={t('resources.keyPlaceholder')}
                          onChange={event => updateResourceRow(row.id, { key: event.target.value })}
                        />
                        <span className="mgr-resource-value">{row.fileName || t('resources.noFile')}</span>
                        <label className="mgr-file-btn" htmlFor={`${row.id}-file`}>
                          <FiUpload /> {row.fileName ? t('resources.replace') : t('resources.chooseFile')}
                        </label>
                        <input
                          id={`${row.id}-file`}
                          className="mgr-hidden-input"
                          type="file"
                          aria-label={t('resources.chooseFileFor', { number: index + 1 })}
                          onChange={event => { void readResourceFile(row.id, event.target.files?.[0]); event.target.value = ''; }}
                        />
                        <button
                          type="button"
                          className="mgr-link-btn"
                          aria-label={t('resources.removeNumber', { number: index + 1 })}
                          onClick={() => setResourceRows(rows => rows.filter(item => item.id !== row.id))}
                        >
                          <FiTrash2 aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {selectedId === 'devexpress-report' && (
                  <div className="mgr-resource-row">
                    <span>{t('resources.header')}</span>
                    <span className="mgr-resource-value">{resourceFileName || t('resources.noResxLoaded')}</span>
                    <label className="mgr-file-btn" htmlFor="mgr-resource-file">
                      <FiUpload /> {t('resources.loadResx')}
                    </label>
                    <input id="mgr-resource-file" className="mgr-hidden-input" type="file" accept=".resx" onChange={handleResourceFileChange} />
                    {(resourceXml || resourceFileName) && (
                      <button type="button" className="mgr-link-btn" onClick={() => { setResourceXml(''); setResourceFileName(''); }}>
                        {t('resources.clear')}
                      </button>
                    )}
                  </div>
                )}
                {selectedId === 'jasperreports' && (
                  <div className="mgr-resource-row">
                    <span>{t('resources.jrxmlSubreports')}</span>
                    <span className="mgr-resource-value">{jrxmlResourceFileNames.length ? jrxmlResourceFileNames.join(', ') : t('resources.noJrxmlLoaded')}</span>
                    <label className="mgr-file-btn" htmlFor="mgr-jrxml-resource-files">
                      <FiUpload /> {t('resources.loadJrxmlFiles')}
                    </label>
                    <input id="mgr-jrxml-resource-files" className="mgr-hidden-input" type="file" accept=".jrxml" multiple onChange={handleJrxmlResourceFilesChange} />
                    {jrxmlResourceFileNames.length > 0 && (
                      <button type="button" className="mgr-link-btn" onClick={() => { setJrxmlResourceMap({}); setJrxmlResourceFileNames([]); }}>
                        {t('resources.clear')}
                      </button>
                    )}
                  </div>
                )}
                {selectedId === 'rpx' && (
                  <div className="mgr-resource-row">
                    <span>{t('resources.rpxSubreports')}</span>
                    <span className="mgr-resource-value">{rpxResourceFileNames.length ? rpxResourceFileNames.join(', ') : t('resources.noRpxLoaded')}</span>
                    <label className="mgr-file-btn" htmlFor="mgr-rpx-resource-files">
                      <FiUpload /> {t('resources.loadRpxFiles')}
                    </label>
                    <input id="mgr-rpx-resource-files" className="mgr-hidden-input" type="file" accept=".rpx" multiple onChange={handleRpxResourceFilesChange} />
                    {rpxResourceFileNames.length > 0 && (
                      <button type="button" className="mgr-link-btn" onClick={() => { setRpxResourceMap({}); setRpxResourceFileNames([]); }}>
                        {t('resources.clear')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="mgr-pane-footer">
              <span className="mgr-source-ready">
                {sourceFileName
                  ? <><FiFileText /> {sourceFileName}{!sourceBase64 && ` · ${t('workbench.lines', { count: lineCount })}`}</>
                  : sourceReady
                    ? <><FiCheckCircle /> {t('workbench.lines', { count: lineCount })}</>
                    : t('workbench.awaitingSource')}
                {sourceFileName && (
                  <button type="button" className="mgr-link-btn" onClick={() => { setSourceCode(''); setSourceBase64(null); setSourceFileName(''); }}>
                    {t('resources.clear')}
                  </button>
                )}
              </span>
              <button
                className="mgr-btn mgr-btn-primary"
                onClick={handleConvert}
                disabled={converting || !sourceReady}
                title={t('workbench.convertShortcut')}
              >
                {converting
                  ? <><FiRefreshCw className="mgr-spin" /> {t('converting')}</>
                  : <>{hasConverted ? t('workbench.convertAgain') : t('convert')} <span className="mgr-arrow">→</span></>}
              </button>
            </div>
          </div>

          <div className="mgr-drag-handle" onMouseDown={handleDragStart} title={t('dragToResize')} />

          <div className="mgr-pane mgr-result-pane" style={{ flex: 1 }}>
            <div className="mgr-pane-header mgr-result-header">
              <div className="mgr-pane-title">
                <strong>{t('workbench.result')}</strong>
                <span className={`mgr-result-status${stale ? ' is-stale' : hasConverted ? ' is-current' : ''}`} role="status">
                  {stale ? <FiAlertTriangle aria-hidden="true" /> : hasConverted ? <FiCheckCircle aria-hidden="true" /> : null}
                  {!hasConverted ? t('workbench.awaitingConversion')
                    : stale ? t('workbench.statusStale')
                      : pdfUrl ? t('workbench.statusCurrent') : t('workbench.statusConverted')}
                </span>
              </div>
              <div className="mgr-pane-header-actions">
                <button className="mgr-icon-btn" onClick={handleCopy} disabled={!pvadCode} title={t('copyToClipboard')}>
                  <FiCopy /> {copied ? t('copied') : t('copy')}
                </button>
                <button
                  className="mgr-icon-btn"
                  onClick={handleDownload}
                  disabled={!pvadCode}
                  title={t(isDesigner ? 'downloadJsonFile' : 'downloadCsFile')}
                >
                  <FiDownload /> {t(isDesigner ? 'downloadJson' : 'downloadCs')}
                </button>
              </div>
            </div>
            {hasConverted && (
              <dl className="mgr-summary" aria-label={t('summary.label')}>
                <div className="is-converted"><dt>{t('summary.converted')}</dt><dd>{summary?.convertedCount ?? 0}</dd></div>
                <div className={warningCount > 0 ? 'is-review' : ''}><dt>{t('summary.review')}</dt><dd>{warningCount}</dd></div>
                <div className={errorCount > 0 ? 'is-missing' : ''}><dt>{t('summary.notTransferred')}</dt><dd>{errorCount}</dd></div>
                {reportImages.length > 0 && (
                  <div className={missingImages > 0 ? 'is-missing' : 'is-converted'}>
                    <dt>{t('images.summary')}</dt>
                    <dd>{missingImages > 0 ? t('images.summaryMissing', { count: missingImages }) : t('images.summaryComplete', { count: reportImages.length })}</dd>
                  </div>
                )}
                {durationMs !== null && <div><dt>{t('summary.duration')}</dt><dd>{t('summary.milliseconds', { ms: durationMs })}</dd></div>}
              </dl>
            )}
            <div className="mgr-result-tabs" role="tablist" aria-label={t('workbench.resultViews')}>
              {resultViews.map(view => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={resultView === view}
                  className={resultView === view ? 'is-active' : ''}
                  onClick={() => setResultView(view)}
                  key={view}
                >
                  {t(`workbench.${view}`)}
                  {view === 'diagnostics' && diagnostics.length > 0 && <span>{diagnostics.length}</span>}
                </button>
              ))}
            </div>
            {(resultView === 'output' || resultView === 'compare') && <div className="mgr-editor-wrapper">
              {resultView === 'compare' ? (
                <DiffEditor
                  language="csharp"
                  original={convertedSource ?? sourceCode}
                  modified={pvadCode}
                  options={{ ...editorOptions, readOnly: true, renderSideBySide: true, originalEditable: false }}
                  height="100%"
                />
              ) : (
                <Editor
                  language={isDesigner ? 'json' : 'csharp'}
                  value={pvadCode}
                  options={{ ...editorOptions, readOnly: true, lineNumbers: 'on' }}
                  height="100%"
                />
              )}
            </div>}
            {resultView === 'preview' && (
              <div className="mgr-preview mgr-preview-embedded">
                <div className="mgr-preview-header">
                  <span>{isSpreadsheetCode ? t('preview.spreadsheetHeader') : t('preview.pdfHeader')}</span>
                  {pdfDataUrl && !isSpreadsheetCode && (
                    <button className="mgr-preview-action" type="button" onClick={handleOpenPreviewInViewer}>
                      <FiExternalLink />
                      {t('preview.openInPdfViewer')}
                    </button>
                  )}
                </div>
                {pdfUrl
                  ? <iframe className="mgr-pdf-frame" src={pdfUrl} title={isSpreadsheetCode ? t('preview.spreadsheetHeader') : t('preview.pdfHeader')} />
                  : (
                    <div className="mgr-pdf-empty">
                      <FiFileText size={32} />
                      <p>{hasConverted ? t('preview.unavailable') : t('preview.emptyPrompt')}</p>
                    </div>
                  )}
              </div>
            )}
            {resultView === 'diagnostics' && (
              <div className="mgr-result-diagnostics">
                {!hasConverted ? (
                  <div className="mgr-pdf-empty"><FiCheckCircle size={32} /><p>{t('workbench.noDiagnosticsYet')}</p></div>
                ) : (
                  <>
                    {diagnostics.length === 0 && <p className="mgr-diag-none"><FiCheckCircle aria-hidden="true" /> {t('diagnostics.noIssues')}</p>}
                    {diagnostics.some(diagnostic => diagnostic.line) && (
                      <p className="mgr-diag-hint">{findingsMatchSource ? t('findings.hint') : t('findings.stale')}</p>
                    )}
                    {diagnostics.length > 0 && (
                      <ul className="mgr-diag-list">
                        {orderedDiagnostics.map(({ diagnostic, index }) => {
                          const range = lineRangeOf(diagnostic);
                          return (
                            <li
                              key={`${diagnostic.code}-${index}`}
                              className={`mgr-diag-item mgr-diag-${diagnostic.severity.toLowerCase()}${focusedFinding === index ? ' is-focused' : ''}`}
                            >
                              <code className="mgr-diag-code">{displayDiagnosticCode(diagnostic.code)}</code>
                              <span>{diagnostic.message}</span>
                              {range && (
                                <button
                                  type="button"
                                  className="mgr-diag-line"
                                  disabled={!findingsMatchSource}
                                  onClick={() => showFindingInSource(diagnostic, index)}
                                  aria-label={t('findings.showLine', { line: range.start, message: diagnostic.message })}
                                >
                                  {range.end > range.start
                                    ? t('findings.lines', { start: range.start, end: range.end })
                                    : t('findings.line', { line: range.start })}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {pdfTrust && <PdfTrustMigrationReport report={pdfTrust} documentationBaseUrl={designerDocumentationUrl} />}
                  </>
                )}
              </div>
            )}
            {isDesigner && (
              <div className="mgr-pane-footer mgr-pane-footer-right">
                <button
                  className="mgr-btn mgr-btn-primary"
                  onClick={handleOpenInDesigner}
                  disabled={!reportDesign}
                  title={t('openInDesignerTitle')}
                >
                  <FiLayout /> {t('openInDesigner')}
                </button>
              </div>
            )}
          </div>
        </div>
        </div>
      </main>
    </MigrationWorkspace>
  );
};

export default MigrationsPage;
