using PVAD.Licensing;
if (args.Length != 2)
{
    Console.Error.WriteLine("Usage: FirstPdf <native-license-file> <new-output.pdf>");
    return 64;
}
PvadLicense.LoadFromFile(args[0]);
FirstPdfExample.Write(args[1]);
Console.WriteLine("Created a synthetic PDF. Inspect the result before using it as a template.");
return 0;
