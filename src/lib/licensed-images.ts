/**
 * תמונות תוכן שאין להן רישיון מתועד, ומה מוצג במקומן.
 *
 * בבדיקה המשפטית נמצאו תמונות שמקורן לא ידוע ושנראות כמו צילומים של
 * אחרים (LEGAL-AUDIT.md, ASSET-LICENSES.md). הקבצים והשורות במסד לא
 * נמחקו: ההחלפה נעשית רק בקריאה. תמונה חדשה שתועלה בניהול מקבלת שם
 * אחר ולכן תוצג כרגיל. אם יימצא רישיון לתמונה, מוחקים את השורה שלה.
 *
 * הערך: נתיב לאיור מקורי, או null = הגרפיקה הכללית של האתר.
 */
const REPLACED: Record<string, string | null> = {
  "0e1f478d-bfe6-4f4a-84b5-46941f2fe094.jpg": "/images/categories/speakers.webp",
  "1f96c549-18d1-418d-811a-34b8d71280b5.jpg": "/images/categories/scaffolding.webp",
  "3289f37a-5a49-4d3f-93bb-42764b351aae.jpg": "/images/categories/bouncy.webp",
  "626652e7-88ad-45ea-b74f-36657372c311.jpg": "/images/categories/stage.webp",
  "67d45cba-e565-48ed-8991-d7aab02f1882.jpg": "/images/categories/tent.webp",
  "9aefdb29-9f8d-4d01-a005-630c8f3b8329.jpg": "/images/categories/light.webp",
  "b30daae1-0039-48a2-9d93-72dfd29ec92c.jpg": "/images/categories/motorhome.webp",
  "eb86222d-7a4e-4599-a35c-a3b2609ee09d.webp": "/images/categories/radio.webp",
  "rihut-eruim.jpg": "/images/categories/events.webp",
  "51cd1789-be70-4ca1-8cf2-8b71d16bc1c0.jpg": null,
  "80f03f88-9805-41fc-9826-6c89eec27efe.jpg": null,
  "f40fbb59-75df-4b9c-b440-3ae2377bd89f.jpg": null,
  "fdb60ac8-5d60-4aa0-9812-cf7532d8c8ac.jpg": null,
};

export function licensedImage(url: string | null | undefined): string | null {
  if (!url) return null;
  const file = url.split("?")[0].split("/").pop() ?? "";
  return file in REPLACED ? REPLACED[file] : url;
}
