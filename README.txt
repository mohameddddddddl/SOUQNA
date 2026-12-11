SOUQNA - المرحلة الثانية (الحسابات)

مهم:
- هذه نسخة واجهة + تسجيل حقيقي عبر Firebase Authentication وحفظ ملف المستخدم في Firestore.
- لا يوجد حتى الآن نظام إضافة منتجات أو طلبات أو دفع أو شحن. المنتجات الموجودة أمثلة تجريبية.
- لا ترفع بيانات Firebase السرية أو كلمات مرور. إعدادات Firebase الخاصة بالويب ليست بديلًا عن قواعد Firestore الآمنة.

الملفات:
index.html
style.css
app.js
firebase-config.js
firestore.rules

خطوات الرفع:
1) فك ضغط الملف.
2) ارفع الملفات الخمسة إلى جذر مستودع GitHub نفسه (نفس المكان الذي يوجد فيه index.html القديم).
3) استبدل الملفات القديمة عند السؤال، ثم اعمل Commit changes.
4) انتظر تحديث GitHub Pages وافتح رابط الموقع.

إعداد Firebase (مطلوب لتفعيل الحسابات):
1) افتح https://console.firebase.google.com/ وأنشئ مشروعًا باسم SOUQNA.
2) من Project settings > General > Your apps، أضف تطبيق Web (علامة </>).
3) انسخ firebaseConfig الذي يظهر لك.
4) افتح firebase-config.js واستبدل القيم التجريبية بقيم مشروعك الحقيقية.
5) من Authentication > Get started > Sign-in method فعّل Email/Password.
6) من Firestore Database أنشئ قاعدة بيانات.
7) افتح Firestore > Rules وانسخ محتوى firestore.rules ثم اضغط Publish.
8) من Authentication > Settings > Authorized domains أضف نطاق GitHub Pages الخاص بموقعك، مثل USERNAME.github.io (استخدم نطاقك الحقيقي).

بعدها:
- زر "حسابي" يفتح تسجيل الدخول.
- زر "ابدأ البيع" يفتح إنشاء حساب بائع.
- إنشاء الحساب يحفظ الاسم والبريد ونوع الحساب في users داخل Firestore.
- نسيت كلمة المرور يرسل رابط استعادة للبريد.

تنبيه بخصوص الحسابات التجارية:
بما أن إجراءات البيع التجاري والمدفوعات قد تتطلب سنًا قانونيًا وبيانات رسمية، نفّذ أي تسجيل تجاري أو ربط دفع رسمي بمساعدة ولي أمرك، ولا تجمع بيانات بطاقات الدفع داخل هذا الموقع.
