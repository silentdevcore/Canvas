/** Keep technical C# names readable inside translated RTL prose without altering the text. */
export default function DocsText({ children }: { children: string }) {
  return <>{children.split(/(C#(?: Model| PDF)?)/g).map((text, index) => index % 2
    ? <bdi key={index} dir="ltr">{text}</bdi>
    : text)}</>;
}
