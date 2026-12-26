// All interface text for the public pages, in English and Arabic.
// Pages the main navigation links to, in the same order as the nav labels below.
export const NAV_PATHS = ['/', '/about', '/services', '/membership', '/trainers', '/contact'];

export const copy = {
  en: {
    nav: ['Home', 'About', 'Services', 'Membership', 'Trainers', 'Contact'],
    login: 'Member Login', join: 'Join Now', logoutNav: 'Logout', eyebrow: 'YOUR GOALS. YOUR GRIND. YOUR GYM.',
    headlineA: 'BUILT BY', headlineB: 'DISCIPLINE.',
    intro: 'Train with purpose, build lasting strength, and make every session count at BNB GYM.',
    explore: 'Explore Memberships', learn: 'Discover Our Gym',
    stat1: 'Members supported', stat2: 'Expert coaching', stat3: 'Your next level',
    aboutTag: 'MORE THAN A WORKOUT', aboutTitle: 'A stronger you starts here.',
    aboutText: 'A focused training environment, clear guidance, and a plan that helps you keep moving forward.',
    servicesTag: 'WHAT WE OFFER', servicesTitle: 'TRAIN YOUR WAY',
    services: [
      ['Strength Training', 'Build strength with structured sessions and quality equipment.'],
      ['Personal Training', 'Get focused coaching and a plan shaped around your goals.'],
      ['Fitness Guidance', 'Create consistent habits with practical training guidance.']
    ],
    learnMore: 'Learn more', storeNav: 'Store',
    plansTag: 'MEMBERSHIP', plansTitle: 'FIND YOUR FIT', choosePlan: 'Choose plan', featured: 'FEATURED',
    trainersTag: 'THE PEOPLE BEHIND YOUR PROGRESS', trainersTitle: 'COACHING THAT MOVES YOU',
    trainersText: 'Meet our team at the gym and find the right support for your training journey.',
    ctaTitle: 'READY TO GET STARTED?', ctaText: 'Your next chapter starts with one session.',
    contact: 'Contact the Gym', footer: 'Train smart. Stay consistent. Get stronger.',
    address: 'BNB GYM, Kafr El-Zayat, Gharbia', hours: 'Winter: 3 PM – 1 AM · Summer: 4 PM – 2 AM', phone: '01210021752',
    copyright: '© 2026 Zeyad Emad — All rights reserved.',
    facebook: 'Facebook',
    auth: {
      kicker: 'YOUR BNB GYM ACCOUNT', back: 'Back to home',
      loginTitle: 'Welcome back', registerTitle: 'Start your journey',
      loginLoadingTitle: 'Getting your training space ready',
      loginLoadingMessage: 'We are securely checking your member account. Your next session is just a moment away.',
      loginLoadingTagline: 'YOUR TRAINING. YOUR NEXT LEVEL.',
      loginIntro: 'Sign in to access your member account.',
      registerIntro: 'Create an account. An administrator must review your request before your membership is activated.',
      fullName: 'Full name', namePlaceholder: 'Enter your name',
      phone: 'Phone number', phonePlaceholder: 'Enter your phone number',
      height: 'Height (cm)', weight: 'Weight (kg)',
      measurementRules: 'Height must be 50–300 cm and weight 20–500 kg.',
      email: 'Email address', password: 'Password', passwordPlaceholder: 'At least 8 characters',
      confirmPassword: 'Confirm password', confirmPasswordPlaceholder: 'Re-enter your password',
      genericError: 'Something went wrong. Please check your details and try again.',
      registerSuccess: 'Your registration request was received. Please wait for admin approval.',
      loginSubmit: 'Sign in', registerSubmit: 'Submit registration request',
      noAccount: 'New to BNB GYM?', haveAccount: 'Already have an account?',
      createAccount: 'Create account', signIn: 'Sign in',
      notice: ''
    },
    checkout: {
      kicker: 'MEMBERSHIP / PAYMENT', back: 'Back to home',
      title: 'Complete your membership request',
      selected: 'Selected plan', duration: 'Duration', amount: 'Membership amount',
      loading: 'Loading membership details…', loadError: 'Could not load membership details. Please try again later.',
      methods: 'Payment method', vodafone: 'Vodafone Cash', instapay: 'InstaPay',
      vodafoneLabel: 'Transfer number', instapayLabel: 'InstaPay transfer number',
      receipt: 'Upload transfer receipt', fileRules: 'Allowed: JPG, PNG, PDF · Maximum size: 5 MB',
      invoice: 'Invoice number', invoiceDate: 'Invoice date', planLabel: 'Membership',
      underReview: 'Under review', selectedMethod: 'Selected method',
      copyNumber: 'Copy number', copyDetails: 'Copy details', copied: 'Copied',
      copyFailed: 'Could not copy automatically. Please copy the number manually.',
      invalidType: 'Unsupported file. Choose a JPG, PNG, or PDF file.',
      tooLarge: 'The receipt must not exceed 5 MB.',
      emptyFile: 'The selected file is empty. Choose another receipt.',
      notice: 'Transfer the exact amount shown above, then upload your receipt here. The gym will review it before activating your membership.',
      submitReceipt: 'Submit receipt for review', submitting: 'Submitting…',
      successTitle: 'Receipt submitted', successText: 'Your payment receipt was uploaded. The gym will review it before activating your membership.',
      goToDashboard: 'Go to member dashboard',
      networkError: 'Could not connect to the server. Please try again.',
      genericError: 'Could not submit your receipt. Please try again.',
      sessionError: 'Your session expired or your account cannot submit this invoice. Sign in again.',
      invoiceConflict: 'This invoice cannot accept a receipt right now.',
      tooManyRequests: 'Too many requests. Please wait and try again.'
    },
    store: {
      kicker: 'BNB GYM / STORE', title: 'Store',
      intro: 'Training essentials picked for your routine. Find your gear, add it to your bag, and order directly from the gym.',
      collection: 'THE GYM EDIT', productsLabel: 'products',
      categoriesLabel: 'Product categories', allCategories: 'All gear',
      loading: 'Loading the store…', loadError: 'We could not load the store right now. Please try again.',
      categoryEmpty: 'There are no products in this category yet.',
      buyerName: 'Your name', buyerPhone: 'Phone number',
      orderSubmitting: 'Creating your order…', orderError: 'Could not place your order. Please try again.',
      increaseQuantity: 'Increase quantity', decreaseQuantity: 'Decrease quantity',
      stockLimit: 'Stock limit reached',
      empty: 'No products are available right now. Please check back soon.',
      add: 'Add to cart', outOfStock: 'Out of stock', noImage: 'No image',
      cartTitle: 'Your cart', cartEmpty: 'Your cart is empty.', each: 'each', total: 'Total',
      remove: 'Remove', clear: 'Clear cart', order: 'Send order on WhatsApp',
      note: 'Your order is confirmed with the gym on WhatsApp, where payment is arranged.'
    },
    pages: {
      hoursTitle: 'Opening hours', winter: 'Winter', summer: 'Summer',
      winterTime: '3:00 PM – 1:00 AM', summerTime: '4:00 PM – 2:00 AM',
      refund: 'Refund policy: the maximum period to request a subscription refund is 48 hours from the payment time.',
      learnAbout: 'Learn more about us', meetTrainers: 'Meet the trainers', askWhatsapp: 'Ask on WhatsApp',
      about: {
        kicker: 'ABOUT BNB GYM', title: 'More than a gym. A place to keep showing up.',
        paragraphs: [
          'BNB GYM was built on a simple idea: results come from showing up, day after day. In Kafr El-Zayat, we give you a place to train with focus, a plan you can follow, and an atmosphere that pushes you forward without pressure.',
          'Whether you are lifting for the first time or chasing a new personal best, you will find guidance that fits your level and your goals, and recovery services such as massage and cupping to help your body keep up with your ambition.'
        ],
        philosophyTitle: 'Our training philosophy',
        pillars: [
          ['Consistency', 'Small sessions repeated beat one big effort. We help you build a routine you can actually keep.'],
          ['Guidance', 'Good training starts with a clear plan. Ask our team and train with confidence, not guesswork.'],
          ['Recovery', 'Strength is built while you rest. That is why we offer massage and cupping sessions at the gym.']
        ],
        ctaTitle: 'Ready to start?', ctaText: 'Pick the membership that fits you and begin your next chapter.', cta: 'See memberships'
      },
      servicesPage: { kicker: 'WHAT WE OFFER', title: 'Services', intro: 'Training, guidance, and recovery, all in one place.' },
      membershipPage: { kicker: 'MEMBERSHIP', title: 'Choose your membership', intro: 'Pick a plan, pay with Vodafone Cash or InstaPay, and upload your transfer receipt for review.', question: 'Questions about a plan?' },
      trainersPage: {
        kicker: 'THE TEAM', title: 'Our trainers', intro: 'Meet the coaches who will guide your training.',
        empty: 'Trainer profiles will appear here soon.', cta: 'Ask about private training'
      },
      contactPage: {
        kicker: 'CONTACT', title: 'Contact BNB GYM',
        intro: 'WhatsApp is the best way to reach us for subscriptions, payments, and bookings.',
        whatsapp: 'Message us on WhatsApp', addressLabel: 'Address', phoneLabel: 'Phone / WhatsApp'
      },
      forgotLink: 'Forgot your password?',
      forgot: {
        back: 'Back to sign in', title: 'Reset your password',
        intro: 'Enter the email of your account and we will help you set a new password.',
        submit: 'Send reset request',
        submitting: 'Sending…',
        notice: 'If an account exists for this email, a password reset link has been sent.',
        error: 'Could not send the reset request. Please try again.',
        tooManyRequests: 'Please wait before requesting another reset link.'
      },
      reset: {
        back: 'Back to sign in', title: 'Choose a new password', intro: 'Use at least 8 characters.',
        newPassword: 'New password', confirm: 'Confirm new password', submit: 'Save new password',
        mismatch: 'The two passwords do not match.',
        submitting: 'Saving…',
        success: 'Your password has been changed. You can now sign in.',
        invalidLink: 'This reset link is invalid or has expired. Request a new one.',
        error: 'Could not reset your password. Please try again.'
      },
      accountStatus: {
        contact: 'Contact the gym on WhatsApp', home: 'Back to home', signIn: 'Sign in',
        pending: { title: 'Your account is waiting for approval', text: 'Thank you for registering. An administrator reviews every registration request, and you will be able to sign in once your account is approved.' },
        rejected: { title: 'Registration not approved', text: 'Your registration request was not approved. Please contact the gym on WhatsApp for more information.' },
        suspended: { title: 'Account suspended', text: 'Your account is currently suspended. Please contact the gym on WhatsApp to find out more.' }
      }
    },
    dashboard: {
      kicker: 'MEMBER AREA', welcome: 'Welcome', role: 'Role',
      roles: { member: 'Member', trainer: 'Trainer', admin: 'Administrator' },
      profileSettings: 'Profile settings',
      loading: 'Loading your information…', loadingMessage: 'Preparing your dashboard…', loadError: 'Could not load your subscription. Please try again.',
      noSubTitle: 'No active subscription', noSubText: 'You do not have an active membership right now.', choosePlan: 'Choose a plan',
      amount: 'Amount', endsOn: 'Ends on', daysRemaining: 'Days remaining',
      newTitle: 'New subscription',
      newIntro: 'Choose a plan, pay with Vodafone Cash or InstaPay, then upload your transfer receipt. Your membership starts only after the gym approves the payment.',
      step1: '1. Choose a plan', step2: '2. Pay', step3: '3. Upload your receipt',
      plansError: 'Could not load the plans. Please try again later.',
      amountToPay: 'Amount to pay', submit: 'Submit for review', submitting: 'Sending…',
      successTitle: 'Receipt received',
      successText: 'Your payment is waiting for the gym to review it. Your membership starts after approval.',
      invoiceLabel: 'Invoice number', statusLabel: 'Status', underReview: 'Under review', another: 'Start another request',
      historyTitle: 'Invoice history', historyEmpty: 'You have not created any invoices yet.',
      historyLoadError: 'Could not load your invoices. Please try again.',
      statusLabels: {
        awaiting_payment: 'Awaiting payment', under_review: 'Under review', approved: 'Approved', rejected: 'Rejected'
      },
      reasonLabel: 'Reason', reuploadButton: 'Upload new receipt',
      trainersTitle: 'Train with a coach', trainersEmpty: 'No trainers are available right now.',
      trainersLoadError: 'Could not load trainers. Please try again.',
      sendRequest: 'Send request',
      requestStatusLabels: { pending: 'Pending', accepted: 'Accepted', rejected: 'Declined', cancelled: 'Cancelled' },
      cancelRequest: 'Cancel request', cancellingRequest: 'Cancelling…',
      cancelRequestTitle: 'Cancel training request?',
      cancelRequestMessage: 'Cancel the training request sent to {trainer}?',
      cancelRequestConfirm: 'Confirm cancellation', cancelRequestKeep: 'Keep request',
      sendRequestAgain: 'Send another request',
      errors: {
        network: 'Could not reach the server. Check your connection and try again.',
        conflict: 'A receipt cannot be uploaded for this invoice right now.',
        tooMany: 'Too many attempts. Please wait a minute and try again.',
        session: 'Your session has expired. Please sign in again.',
        generic: 'Something went wrong. Please try again.'
      }
    },
    notFound: { title: 'Page not found', text: 'The page you are looking for does not exist.', home: 'Back to home' }
  },
  ar: {
    nav: ['الرئيسية', 'عن الجيم', 'الخدمات', 'الاشتراكات', 'المدربون', 'تواصل معنا'],
    login: 'دخول الأعضاء', join: 'اشترك الآن', logoutNav: 'تسجيل الخروج', eyebrow: 'هدفك. مجهودك. جيمك.',
    headlineA: 'القوة تبدأ', headlineB: 'بالالتزام.',
    intro: 'اتمرّن بهدف، وابني قوة تستمر معاك، وخلي كل تمرينة خطوة لقدّام في BNB GYM.',
    explore: 'اكتشف الاشتراكات', learn: 'اكتشف الجيم',
    stat1: 'اهتمام بكل عضو', stat2: 'تدريب متخصص', stat3: 'خطوتك الجاية',
    aboutTag: 'أكتر من مجرد تمرين', aboutTitle: 'نسخة أقوى منك بتبدأ هنا.',
    aboutText: 'بيئة تدريب منظمة، وتوجيه واضح، وخطة تساعدك تكمّل وتتطور باستمرار.',
    servicesTag: 'بنقدملك إيه', servicesTitle: 'اتمرّن بطريقتك',
    services: [
      ['تمارين القوة', 'طوّر قوتك من خلال تمارين منظمة ومعدات مناسبة.'],
      ['التدريب الشخصي', 'تدريب مركز وخطة مناسبة لأهدافك.'],
      ['إرشادات اللياقة', 'ابني عادات ثابتة بإرشادات عملية تساعدك في التمرين.']
    ],
    learnMore: 'اعرف أكتر', storeNav: 'المتجر',
    plansTag: 'العضويات', plansTitle: 'اختار نظامك', choosePlan: 'اختار الاشتراك', featured: 'اختيار مميز',
    trainersTag: 'فريق يساعدك تتقدم', trainersTitle: 'تدريب يحرّكك للأمام',
    trainersText: 'اتعرّف على فريقنا داخل الجيم واختار الدعم المناسب لرحلتك الرياضية.',
    ctaTitle: 'جاهز تبدأ؟', ctaText: 'خطوتك الجديدة بتبدأ بتمرينة واحدة.',
    contact: 'تواصل مع الجيم', footer: 'اتمرّن بذكاء. استمر. خليك أقوى.',
    address: 'BNB GYM، كفر الزيات، الغربية', hours: 'الشتاء: من 3 العصر لـ 1 بليل · الصيف: من 4 العصر لـ 2 بليل', phone: '01210021752',
    copyright: '© 2026 Zeyad Emad — جميع الحقوق محفوظة.',
    facebook: 'فيسبوك',
    auth: {
      kicker: 'عضويتك في BNB GYM', back: 'العودة للرئيسية',
      loginTitle: 'أهلاً بعودتك', registerTitle: 'ابدأ رحلتك',
      loginLoadingTitle: 'بنجهّزلك دخولك للجيم',
      loginLoadingMessage: 'بنتأكد من بيانات حسابك بأمان. استنى لحظة وهنفتحلك مساحة تمرينك.',
      loginLoadingTagline: 'تمرينك. خطوتك الجاية.',
      loginIntro: 'سجّل دخولك للوصول إلى حساب العضو.',
      registerIntro: 'أنشئ حسابك، وبعدها هيراجع الأدمن طلب التسجيل قبل تفعيل العضوية.',
      fullName: 'الاسم الكامل', namePlaceholder: 'اكتب اسمك',
      phone: 'رقم الهاتف', phonePlaceholder: 'اكتب رقم هاتفك',
      height: 'الطول (سم)', weight: 'الوزن (كجم)',
      measurementRules: 'الطول من 50 إلى 300 سم، والوزن من 20 إلى 500 كجم.',
      email: 'البريد الإلكتروني', password: 'كلمة المرور', passwordPlaceholder: '٨ أحرف على الأقل',
      confirmPassword: 'تأكيد كلمة المرور', confirmPasswordPlaceholder: 'أعد كتابة كلمة المرور',
      genericError: 'حصل خطأ. تأكد من البيانات وجرب تاني.',
      registerSuccess: 'طلب التسجيل اتبعت بنجاح. استنى موافقة الأدمن.',
      loginSubmit: 'تسجيل الدخول', registerSubmit: 'إرسال طلب التسجيل',
      noAccount: 'لسه معندكش حساب؟', haveAccount: 'عندك حساب بالفعل؟',
      createAccount: 'إنشاء حساب', signIn: 'تسجيل الدخول',
      notice: ''
    },
    checkout: {
      kicker: 'الاشتراكات / الدفع', back: 'العودة للرئيسية',
      title: 'إتمام طلب الاشتراك',
      selected: 'الاشتراك المختار', duration: 'المدة', amount: 'قيمة الاشتراك',
      loading: 'جاري تحميل تفاصيل الاشتراك…', loadError: 'مقدرناش نحمّل تفاصيل الاشتراك. حاول تاني بعدين.',
      methods: 'طريقة الدفع', vodafone: 'فودافون كاش', instapay: 'إنستا باي',
      vodafoneLabel: 'حوّل على الرقم ده', instapayLabel: 'رقم إنستا باي للتحويل',
      receipt: 'ارفع إيصال التحويل', fileRules: 'المسموح: JPG أو PNG أو PDF · الحد الأقصى: 5 ميجابايت',
      invoice: 'رقم الفاتورة', invoiceDate: 'تاريخ الفاتورة', planLabel: 'الاشتراك',
      underReview: 'قيد المراجعة', selectedMethod: 'طريقة الدفع المختارة',
      copyNumber: 'نسخ الرقم', copyDetails: 'نسخ البيانات', copied: 'تم النسخ',
      copyFailed: 'النسخ التلقائي لم ينجح. انسخ الرقم يدويًا من فضلك.',
      invalidType: 'نوع الملف غير مدعوم. اختار صورة JPG أو PNG أو ملف PDF.',
      tooLarge: 'حجم الإيصال لازم يكون 5 ميجابايت أو أقل.',
      emptyFile: 'الملف اللي اخترته فارغ. اختار إيصال تاني.',
      notice: 'حوّل المبلغ المحدد بالضبط، وبعدها ارفع الإيصال هنا. الجيم هيراجعه قبل تفعيل الاشتراك.',
      submitReceipt: 'إرسال الإيصال للمراجعة', submitting: 'جاري الإرسال…',
      successTitle: 'الإيصال اتبعت', successText: 'إيصال الدفع اترفع، والجيم هيراجعه قبل تفعيل الاشتراك.',
      goToDashboard: 'روح للوحة العضو',
      networkError: 'مش قادرين نتصل بالسيرفر. حاول تاني.',
      genericError: 'مقدرناش نبعت الإيصال. حاول تاني.',
      sessionError: 'الجلسة انتهت أو حسابك مش مسموحله يبعت الفاتورة. سجّل دخول تاني.',
      invoiceConflict: 'مش ممكن نرفع إيصال للفاتورة دي دلوقتي.',
      tooManyRequests: 'طلبات كتير في وقت قصير. استنى شوية وحاول تاني.'
    },
    store: {
      kicker: 'BNB GYM / المتجر', title: 'المتجر',
      intro: 'اختيارات عملية تساعدك في التمرين. اختار احتياجاتك وضيفها للسلة واطلبها مباشرة من الجيم.',
      collection: 'اختيارات الجيم', productsLabel: 'منتجات',
      categoriesLabel: 'تصنيفات المنتجات', allCategories: 'كل المنتجات',
      loading: 'جاري تحميل المتجر…', loadError: 'مقدرناش نحمّل المتجر دلوقتي. حاول تاني.',
      categoryEmpty: 'مفيش منتجات في التصنيف ده حاليًا.',
      buyerName: 'اسمك', buyerPhone: 'رقم الموبايل',
      orderSubmitting: 'جاري تأكيد الطلب…', orderError: 'مقدرناش نأكد طلبك. حاول تاني.',
      increaseQuantity: 'زيادة الكمية', decreaseQuantity: 'تقليل الكمية',
      stockLimit: 'وصلت للكمية المتاحة',
      empty: 'مفيش منتجات متاحة دلوقتي. ارجع تاني قريب.',
      add: 'أضف للسلة', outOfStock: 'غير متوفر', noImage: 'بدون صورة',
      cartTitle: 'سلتك', cartEmpty: 'السلة فاضية.', each: 'للواحدة', total: 'الإجمالي',
      remove: 'حذف', clear: 'تفريغ السلة', order: 'ابعت الطلب على واتساب',
      note: 'طلبك بيتأكد مع الجيم على واتساب، وهناك بيتم ترتيب الدفع.'
    },
    pages: {
      hoursTitle: 'مواعيد العمل', winter: 'الشتاء', summer: 'الصيف',
      winterTime: 'من 3 العصر لـ 1 بليل', summerTime: 'من 4 العصر لـ 2 بليل',
      refund: 'ملحوظة: أقصى موعد لاسترجاع الاشتراك 48 ساعة من وقت الدفع كحد أقصى.',
      learnAbout: 'اعرف أكتر عننا', meetTrainers: 'اتعرّف على المدربين', askWhatsapp: 'اسأل على واتساب',
      about: {
        kicker: 'عن BNB GYM', title: 'أكتر من جيم.. مكان بتكمّل فيه.',
        paragraphs: [
          'BNB GYM اتبنى على فكرة بسيطة: النتيجة بتيجي من الاستمرار يوم ورا يوم. في كفر الزيات، بنوفرلك مكان تتمرّن فيه بتركيز، وخطة تقدر تمشي عليها، وجو بيدفعك لقدّام من غير ضغط.',
          'سواء بتمسك الحديد لأول مرة أو بتدوّر على رقم جديد، هتلاقي توجيه يناسب مستواك وهدفك، وكمان خدمات استشفاء زي المساج والحجامة عشان جسمك يلحق طموحك.'
        ],
        philosophyTitle: 'فلسفتنا في التدريب',
        pillars: [
          ['الاستمرارية', 'تمرينة صغيرة بتتكرر أحسن من مجهود كبير مرة واحدة. بنساعدك تبني روتين تقدر تكمّل عليه.'],
          ['التوجيه', 'التمرين الصح بيبدأ بخطة واضحة. اسأل فريقنا واتمرّن بثقة مش بالتخمين.'],
          ['الاستشفاء', 'القوة بتتبني وانت بترتاح. عشان كده عندنا جلسات مساج وحجامة جوه الجيم.']
        ],
        ctaTitle: 'جاهز تبدأ؟', ctaText: 'اختار الاشتراك اللي يناسبك وابدأ خطوتك الجاية.', cta: 'شوف الاشتراكات'
      },
      servicesPage: { kicker: 'بنقدملك إيه', title: 'الخدمات', intro: 'تدريب وتوجيه واستشفاء في مكان واحد.' },
      membershipPage: { kicker: 'العضويات', title: 'اختار اشتراكك', intro: 'اختار الباقة، وادفع بفودافون كاش أو إنستا باي، وارفع إيصال التحويل للمراجعة.', question: 'عندك سؤال عن باقة؟' },
      trainersPage: {
        kicker: 'الفريق', title: 'المدربون', intro: 'اتعرّف على المدربين اللي هيوجّهوا تمرينك.',
        empty: 'بيانات المدربين هتظهر هنا قريب.', cta: 'اسأل عن التدريب الخاص'
      },
      contactPage: {
        kicker: 'تواصل', title: 'تواصل مع BNB GYM',
        intro: 'واتساب هو أسهل طريقة تتواصل بيها معانا للاشتراكات والدفع والحجز.',
        whatsapp: 'ابعتلنا على واتساب', addressLabel: 'العنوان', phoneLabel: 'الهاتف / واتساب'
      },
      forgotLink: 'نسيت كلمة المرور؟',
      forgot: {
        back: 'العودة لتسجيل الدخول', title: 'استعادة كلمة المرور',
        intro: 'اكتب البريد الإلكتروني بتاع حسابك وهنساعدك تعمل كلمة مرور جديدة.',
        submit: 'إرسال طلب الاستعادة',
        submitting: 'جاري الإرسال…',
        notice: 'لو فيه حساب بالبريد ده، هنبعتله رابط استعادة كلمة المرور.',
        error: 'مقدرناش نبعت طلب الاستعادة. حاول تاني.',
        tooManyRequests: 'استنى شوية قبل ما تطلب رابط استعادة تاني.'
      },
      reset: {
        back: 'العودة لتسجيل الدخول', title: 'اختار كلمة مرور جديدة', intro: 'استخدم 8 أحرف على الأقل.',
        newPassword: 'كلمة المرور الجديدة', confirm: 'تأكيد كلمة المرور', submit: 'حفظ كلمة المرور',
        mismatch: 'كلمتين المرور مش متطابقتين.',
        submitting: 'جاري الحفظ…',
        success: 'كلمة المرور اتغيرت. تقدر تسجّل دخول دلوقتي.',
        invalidLink: 'رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابط جديد.',
        error: 'مقدرناش نغيّر كلمة المرور. حاول تاني.'
      },
      accountStatus: {
        contact: 'تواصل مع الجيم على واتساب', home: 'العودة للرئيسية', signIn: 'تسجيل الدخول',
        pending: { title: 'حسابك في انتظار الموافقة', text: 'شكرًا على التسجيل. الأدمن بيراجع كل طلبات التسجيل، وهتقدر تسجّل دخولك أول ما حسابك يتوافق عليه.' },
        rejected: { title: 'طلب التسجيل غير مقبول', text: 'طلب التسجيل بتاعك ماتوافقش عليه. تواصل مع الجيم على واتساب لمعرفة التفاصيل.' },
        suspended: { title: 'الحساب موقوف', text: 'حسابك موقوف حاليًا. تواصل مع الجيم على واتساب لمعرفة السبب والخطوات.' }
      }
    },
    dashboard: {
      kicker: 'منطقة العضو', welcome: 'أهلاً', role: 'الصفة',
      roles: { member: 'عضو', trainer: 'مدرب', admin: 'أدمن' },
      profileSettings: 'إعدادات الملف',
      loading: 'جاري تحميل البيانات…', loadingMessage: 'بنجهز لوحة التحكم…', loadError: 'مقدرناش نحمّل اشتراكك. حاول تاني.',
      noSubTitle: 'مفيش اشتراك فعّال', noSubText: 'معندكش عضوية فعّالة دلوقتي.', choosePlan: 'اختار باقة',
      amount: 'المبلغ', endsOn: 'بينتهي في', daysRemaining: 'الأيام المتبقية',
      newTitle: 'اشتراك جديد',
      newIntro: 'اختار الباقة، وادفع بفودافون كاش أو إنستا باي، وبعدها ارفع إيصال التحويل. الاشتراك مبيبدأش إلا بعد ما الجيم يوافق على الدفع.',
      step1: '1. اختار الباقة', step2: '2. ادفع', step3: '3. ارفع الإيصال',
      plansError: 'مقدرناش نحمّل الباقات. حاول بعد شوية.',
      amountToPay: 'المبلغ المطلوب', submit: 'إرسال للمراجعة', submitting: 'جاري الإرسال…',
      successTitle: 'استلمنا الإيصال',
      successText: 'الدفع دلوقتي في انتظار مراجعة الجيم. الاشتراك هيبدأ بعد الموافقة.',
      invoiceLabel: 'رقم الفاتورة', statusLabel: 'الحالة', underReview: 'قيد المراجعة', another: 'طلب جديد',
      historyTitle: 'سجل الفواتير', historyEmpty: 'لسه معملتش أي فاتورة.',
      historyLoadError: 'مقدرناش نحمّل فواتيرك. حاول تاني.',
      statusLabels: {
        awaiting_payment: 'في انتظار الدفع', under_review: 'قيد المراجعة', approved: 'متوافق عليها', rejected: 'مرفوضة'
      },
      reasonLabel: 'السبب', reuploadButton: 'ارفع إيصال جديد',
      trainersTitle: 'اتدرب مع مدرب', trainersEmpty: 'مفيش مدربين متاحين دلوقتي.',
      trainersLoadError: 'مقدرناش نحمّل المدربين. حاول تاني.',
      sendRequest: 'ابعت طلب',
      requestStatusLabels: { pending: 'قيد الانتظار', accepted: 'مقبول', rejected: 'مرفوض', cancelled: 'تم الإلغاء' },
      cancelRequest: 'إلغاء الطلب', cancellingRequest: 'جاري الإلغاء…',
      cancelRequestTitle: 'إلغاء طلب التدريب؟',
      cancelRequestMessage: 'هل تريد إلغاء طلب التدريب المرسل إلى {trainer}؟',
      cancelRequestConfirm: 'تأكيد الإلغاء', cancelRequestKeep: 'الاحتفاظ بالطلب',
      sendRequestAgain: 'إرسال طلب جديد',
      errors: {
        network: 'مقدرناش نوصل للسيرفر. اتأكد من الإنترنت وحاول تاني.',
        conflict: 'مينفعش رفع إيصال للفاتورة دي دلوقتي.',
        tooMany: 'محاولات كتير. استنى دقيقة وحاول تاني.',
        session: 'الجلسة انتهت. سجّل دخولك تاني.',
        generic: 'حصل خطأ. حاول تاني.'
      }
    },
    notFound: { title: 'الصفحة غير موجودة', text: 'الصفحة اللي بتدوّر عليها مش موجودة.', home: 'العودة للرئيسية' }
  }
};
