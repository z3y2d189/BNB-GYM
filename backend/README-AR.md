# BNB GYM – Phase 3 Backend Starter

هذه ملفات Overlay تُدمج داخل مشروع Laravel 13 موجود بالفعل؛ ليست نسخة Laravel كاملة.

## متطلبات التشغيل
- PHP 8.3 أو أحدث.
- Laravel 13.
- MySQL.
- Laravel Sanctum 4.
- Composer.

## خطوات التركيب
1. خذ نسخة احتياطية من مشروعك.
2. ادمج مجلدات `app`, `bootstrap`, `config`, `database`, `routes` مع نظائرها في مشروع Laravel. لا تحذف ملفات Laravel الافتراضية الأخرى.
3. تأكد أن `bootstrap/app.php` يحتوي على `api: __DIR__.'/../routes/api.php'`، وأن middleware alias `admin` موجود.
4. أضف قيم `.env.bnb.example` إلى `.env` مع تغيير كلمة مرور الأدمن إلى كلمة قوية خاصة بك.
5. تأكد من إعدادات MySQL في `.env`.
6. شغّل:
   ```bash
   php artisan optimize:clear
   php artisan migrate
   php artisan db:seed
   php artisan route:list --path=api
   ```

إذا كانت migrations السابقة قد أُنشئت بالفعل في قاعدة البيانات، لا تستخدم `migrate:fresh`. راجع `php artisan migrate:status` أولًا. لو الملفات الجديدة لها نفس أسماء migrations التي سبق تشغيلها فلن تُعاد تلقائيًا.

## API endpoints
- `GET /api/plans`
- `GET /api/store/products` (المنتجات النشطة المتاحة)
- `GET /api/store/categories` (التصنيفات النشطة)
- `POST /api/store/orders` (طلب عام: `buyer_name`, `buyer_phone`, `items: [{product_id, quantity}]`, و`note` اختياري؛ يعيد الطلب ورابط واتساب)
- `POST /api/auth/register` (body: `name`, `email`, `phone`, `height` بالسنتيمتر، `weight` بالكيلوجرام، `password`, `password_confirmation`)
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)
- `PATCH /api/auth/profile` (Bearer token؛ body جزئي من `name`, `phone`, `height`, `weight`، أو `profile_photo` كصورة JPG/PNG/WebP حتى 5MB عبر multipart)
- رابط الصورة `profile_photo_url` يظهر في بيانات المستخدم و`GET /api/trainers`؛ يلزم تشغيل `php artisan storage:link` لإتاحتها من `public/storage`.
- `GET /api/nutrition-profile` (Bearer token؛ يعيد بيانات الحساب الأساسية واستمارة التغذية)
- `PATCH /api/nutrition-profile` (Bearer token؛ body جزئي: `name`, `height`, `weight`, `age`, `gender` (`m|f`), `goal_type` (`lose|keep|gain`), `activity_level` (`0..4`), `meals_per_day` (`3|4|5|6`), `goal`, `health_conditions`, `activity_notes`, `favorite_foods`, `disliked_foods`)
- `POST /api/auth/logout` (Bearer token)
- `DELETE /api/auth/account` (Bearer token؛ حذف ناعم مع إخفاء بيانات التعريف، والإبقاء على السجلات المالية والتدريبية؛ الأدمن لا يحذف حسابه بهذه الطريقة)
- `GET /api/invoices` (Bearer token)
- `POST /api/invoices` (Bearer token; body: `plan_key`)
- `GET /api/invoices/{invoice}` (Bearer token)
- `POST /api/invoices/{invoice}/receipt` (multipart field: `receipt`)
- Admin endpoints require Sanctum token for a user whose role is `admin`:
  - `GET /api/admin/users` (اختياري: `role=member|trainer` و`status=...`)
  - `PATCH /api/admin/users/{user}/role` (body: `role: member|trainer`)
  - `DELETE /api/admin/users/{user}` (حذف ناعم لحساب عضو أو مدرب مع إخفاء بياناته؛ حسابات الأدمن محمية)
  - `PATCH /api/admin/users/{user}/approve`
  - `PATCH /api/admin/users/{user}/reject`
  - `GET /api/admin/invoices`
  - `GET /api/admin/invoices/{invoice}/receipt`
  - `PATCH /api/admin/invoices/{invoice}/approve`
  - `PATCH /api/admin/invoices/{invoice}/reject` (body: `note`)
  - `GET /api/admin/store/products`
  - `POST /api/admin/store/products` (إضافة منتج: `name`, `price`, `stock`، و`category_id` اختياري، وباقي الحقول اختيارية)
  - `PATCH /api/admin/store/products/{product}`
  - `DELETE /api/admin/store/products/{product}`
  - `GET /api/admin/store/categories`
  - `POST /api/admin/store/categories` (إضافة تصنيف: `name`، و`is_active` اختياري)
  - `PATCH /api/admin/store/categories/{category}`
  - `DELETE /api/admin/store/categories/{category}` (المنتجات المرتبطة تصبح بلا تصنيف)
  - `GET /api/admin/store/orders`
  - `PATCH /api/admin/store/orders/{order}/status` (body: `status: confirmed|fulfilled|cancelled`)

بيانات الهاتف والطول والوزن محفوظة في سجل المستخدم وتظهر للمستخدم نفسه عبر `GET /api/auth/me`، ويمكن للمدرب والمتدرب تعديلها عبر `PATCH /api/auth/profile`. استمارة بيانات التغذية محفوظة في `member_nutrition_profiles` ومرتبطة بحساب العضو؛ الاسم والطول والوزن تحفظ في `users`. المدرب يستطيع عرض المتدربين الذين قبلوا طلباتهم فقط عبر `GET /api/trainer/members` وتفاصيل متدرب عبر `GET /api/trainer/members/{member}`. للوصول لاستمارة التغذية وبيانات الحساب المرتبطة بها استخدم `GET /api/trainer/members/{member}/nutrition-profile`؛ لا يستطيع المدرب الوصول لملف عضو غير مرتبط به بطلب مقبول.

## بيانات المشروع الحالية
- Monthly: 200 EGP / 30 days.
- Half-month: 150 EGP / 15 days.
- Private training: 800 EGP / 30 days.
- Vodafone Cash: 201020738569.
- InstaPay: 201210021752.
- WhatsApp: 201210021752.

رقم واتساب رسائل طلبات المتجر يضبط في `STORE_WHATSAPP_NUMBER` بصيغة دولية مع أرقام فقط. ينشئ السيرفر الطلب ويثبت أسماء المنتجات وأسعارها وقت الطلب، ثم يعيد `whatsapp_url` لفتحه من الواجهة؛ يحتاج المشتري إلى تأكيد الإرسال في واتساب. لا يُخصم المخزون قبل تأكيد الطلب.

تبدأ طلبات الستور بحالة `awaiting_whatsapp`. يؤكد الأدمن الطلب (`confirmed`) فيُخصم المخزون مرة واحدة؛ وبعد التجهيز يمكن تحويله إلى `fulfilled`. يمكن إلغاء الطلب قبل التأكيد أو بعده (`cancelled`)، ويُعاد المخزون تلقائيًا إذا كان قد خُصم. انتقالات الحالات غير المسموحة ترجع HTTP 409، ونقص المخزون يمنع التأكيد.

تتوفر دوال مساعدة لربط الواجهات بالمسارات السابقة في `frontend-patch/src/services/gymApi.js`، مع تمرير Sanctum token للطلبات المحمية.

الأسعار ومدد الاشتراكات يحددها السيرفر عند إنشاء الفاتورة ولا يعتمد على السعر القادم من الواجهة. إيصالات الدفع تُحفظ على local private storage ولا تُعرض كرابط عام. تفعيل الاشتراك يدوي بعد مراجعة الأدمن للإيصال.

## ملاحظات مهمة
- `User.php` و`DatabaseSeeder.php` قد يستبدلان النسخ الافتراضية؛ راجع أي تعديلات خاصة أضفتها بنفسك قبل الدمج.
- إذا كان مشروع Laravel يحتوي بالفعل على migrations الخاصة بـ Sanctum أو أعمدة role/status، لا تكررها؛ راجع `migrate:status` وملفات migrations قبل التنفيذ.
- هذا Starter يحتاج اختبارًا داخل بيئة Laravel الفعلية قبل اعتباره جاهزًا للإنتاج. لا ترفع بيانات دفع حقيقية أو تستخدمه للإنتاج قبل مراجعة الأمان والصلاحيات.
