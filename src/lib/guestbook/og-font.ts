// next/og(ImageResponse)용 글꼴: 구글 폰트에서 그림에 쓰는 글자만 담은 TTF를 받아 온다.
export async function loadGoogleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`, { next: { revalidate: 86400 } })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url, { next: { revalidate: 86400 } });
    return res.ok ? res.arrayBuffer() : null;
  } catch {
    return null;
  }
}
