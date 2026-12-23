/** רוחבים שקיימים ב-images.imageSizes / deviceSizes (next.config.ts). רוחב אחר מחזיר 400. */
type ImageWidth = 128 | 256 | 384 | 640 | 828 | 1200;

/**
 * כתובת מכווצת (WebP, ברוחב המבוקש) לתמונה מהאחסון, לתגיות ‎<img>‎
 * שאי אפשר להחליף ב-next/image. מנהלים מעלים קבצי PNG של 1-2MB, ובלי
 * זה הגולש מוריד את המקור גם ללוגו של 116px.
 *
 * SVG ו-GIF מונפש נשארים כמו שהם: האופטימייזר לא מקבל אותם.
 */
export function imageUrl(src: string, width: ImageWidth): string {
  if (!src.includes(".supabase.co/storage/v1/object/public/") || /\.(svg|gif)($|\?)/i.test(src)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}
