# Preview — עיצוב נייבי וכתום (לפי ההדמיות)

צילומי מסך מהבנייה המקומית (`next build` + `next start`, בלי חיבור למסד — נתוני הדגמה מ-`src/data/seed.ts`),
ב-deviceScaleFactor 2.

- מסכים: `home`, `categories`, `results`, `category`, `profile`, `guides`, `advertise`, `empty` (עודכנו לעיצוב הנייבי-כתום); `privacy` ו-`state-*` מלבד מגירת הסינון — מהסבב הקודם
- רוחבים: 320 / 390 / 430 (בית, תוצאות, פרופיל) ו-390 / 1440 (כל המסכים)
- מצבים: `state-consent-*` (הסכמת עוגיות), `state-filter-drawer-390`, `state-menu-390`,
  `state-search-focus-390`, `state-footer-credit-390`

בדיקות אוטומטיות שעברו: אין גלילה אופקית בשום רוחב; עוגיית ההסכמה נכתבת; קרדיט RIMOV מוצג ב-125×40
(יחס 640×204) ונפתח בלשונית חדשה; חזרה מפרופיל ספק משחזרת את מיקום הגלילה ברשימה.
