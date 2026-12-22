import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Language = 'fr' | 'en' | 'ar';
const KEY = 'maison-ocre-language';

const PHRASES: [string, string, string][] = [
  ['Console boutique', 'Store console', 'لوحة المتجر'],
  ['Tableau de bord', 'Dashboard', 'لوحة المعلومات'],
  ['Commandes', 'Orders', 'الطلبات'],
  ['Produits', 'Products', 'المنتجات'],
  ['Clients', 'Customers', 'العملاء'],
  ['Analyses', 'Analytics', 'التحليلات'],
  ['Paramètres', 'Settings', 'الإعدادات'],
  ['Boutique', 'Store', 'المتجر'],
  ['Administration', 'Administration', 'الإدارة'],
  ['En ligne · 27 visiteurs', 'Online · 27 visitors', 'متصل · ٢٧ زائرًا'],
  ['Objectif', 'Goal', 'الهدف'],
  ['sur', 'of', 'من'],
  ['Propriétaire', 'Owner', 'المالك'],
  ['Ouvrir le menu', 'Open menu', 'فتح القائمة'],
  ['Fermer le menu', 'Close menu', 'إغلاق القائمة'],
  ['Fermer', 'Close', 'إغلاق'],
  ['Fil d’Ariane', 'Breadcrumb', 'مسار التنقل'],
  ['Rechercher', 'Search', 'بحث'],
  ['Rechercher…', 'Search…', 'بحث…'],
  ['Notifications', 'Notifications', 'الإشعارات'],
  ['Tout marquer comme lu', 'Mark all as read', 'تحديد الكل كمقروء'],
  ['Passer au thème clair', 'Switch to light theme', 'التبديل إلى الوضع الفاتح'],
  ['Passer au thème sombre', 'Switch to dark theme', 'التبديل إلى الوضع الداكن'],
  ['Menu du compte', 'Account menu', 'قائمة الحساب'],
  ['Paramètres de la boutique', 'Store settings', 'إعدادات المتجر'],
  ['Réinitialiser la démo', 'Reset demo data', 'إعادة تعيين بيانات العرض'],
  ['Bonjour, Camille', 'Good morning, Camille', 'صباح الخير، كاميل'],
  ['Bonsoir, Camille', 'Good evening, Camille', 'مساء الخير، كاميل'],
  ['Chiffre d’affaires', 'Revenue', 'الإيرادات'],
  ['Commandes par', 'Orders by', 'الطلبات حسب'],
  ['Panier moyen', 'Average order value', 'متوسط قيمة الطلب'],
  ['Taux de conversion', 'Conversion rate', 'معدل التحويل'],
  ['Sessions', 'Sessions', 'الجلسات'],
  ['articles vendus', 'items sold', 'منتجًا مباعًا'],
  ['Chiffre d’affaires par canal', 'Revenue by channel', 'الإيرادات حسب القناة'],
  ['Répartition des ventes', 'Sales breakdown', 'توزيع المبيعات'],
  ['Dernières commandes', 'Recent orders', 'أحدث الطلبات'],
  ['Cliquez sur une ligne pour ouvrir le détail', 'Select a row to view details', 'اختر صفًا لعرض التفاصيل'],
  ['Tout voir', 'View all', 'عرض الكل'],
  ['Commande', 'Order', 'الطلب'],
  ['Client', 'Customer', 'العميل'],
  ['Statut', 'Status', 'الحالة'],
  ['Total', 'Total', 'الإجمالي'],
  ['À traiter', 'To process', 'قيد المعالجة'],
  ['Commandes à préparer ou à expédier', 'Orders to prepare or ship', 'طلبات بانتظار التجهيز أو الشحن'],
  ['Accepter', 'Accept', 'قبول'],
  ['Accepter la commande', 'Accept order', 'قبول الطلب'],
  ['Expédier', 'Ship', 'شحن'],
  ['Meilleures ventes', 'Top sellers', 'الأكثر مبيعًا'],
  ['Sur la période sélectionnée', 'For the selected period', 'خلال الفترة المحددة'],
  ['Produits actifs', 'Active products', 'المنتجات النشطة'],
  ['Valeur du stock', 'Inventory value', 'قيمة المخزون'],
  ['Stock faible', 'Low stock', 'مخزون منخفض'],
  ['Ruptures', 'Out of stock', 'نفد المخزون'],
  ['À réapprovisionner', 'Needs restocking', 'يحتاج إلى إعادة التخزين'],
  ['Alertes de stock', 'Stock alerts', 'تنبيهات المخزون'],
  ['Aucun produit en stock faible.', 'No products are low on stock.', 'لا توجد منتجات منخفضة المخزون.'],
  ['Exporter', 'Export', 'تصدير'],
  ['Exporter les données', 'Export data', 'تصدير البيانات'],
  ['Ajouter un produit', 'Add product', 'إضافة منتج'],
  ['Ajouter', 'Add', 'إضافة'],
  ['Nouveau produit', 'New product', 'منتج جديد'],
  ['Modifier le produit', 'Edit product', 'تعديل المنتج'],
  ['Enregistrer', 'Save', 'حفظ'],
  ['Enregistrer les modifications', 'Save changes', 'حفظ التغييرات'],
  ['Créer le produit', 'Create product', 'إنشاء المنتج'],
  ['Nom du produit', 'Product name', 'اسم المنتج'],
  ['Référence (SKU)', 'SKU', 'رمز المنتج'],
  ['Catégorie', 'Category', 'الفئة'],
  ['Prix TTC (€)', 'Price incl. tax (€)', 'السعر شامل الضريبة (€)'],
  ['Coût d’achat (€)', 'Cost (€)', 'التكلفة (€)'],
  ['Stock disponible', 'Available stock', 'المخزون المتاح'],
  ['Description', 'Description', 'الوصف'],
  ['Visuel', 'Product image', 'صورة المنتج'],
  ['Prix', 'Price', 'السعر'],
  ['Marge', 'Margin', 'الهامش'],
  ['Ventes 30 j', 'Sales · 30 days', 'المبيعات · ٣٠ يومًا'],
  ['Toutes les catégories', 'All categories', 'كل الفئات'],
  ['Tous les statuts', 'All statuses', 'كل الحالات'],
  ['Tous les stocks', 'All inventory', 'كل المخزون'],
  ['En stock', 'In stock', 'متوفر'],
  ['Stock faible', 'Low stock', 'مخزون منخفض'],
  ['Rupture', 'Out of stock', 'نفد المخزون'],
  ['Brouillon', 'Draft', 'مسودة'],
  ['Archivé', 'Archived', 'مؤرشف'],
  ['Actif', 'Active', 'نشط'],
  ['Toutes', 'All', 'الكل'],
  ['Toutes les commandes', 'All orders', 'كل الطلبات'],
  ['Tous les canaux', 'All channels', 'كل القنوات'],
  ['Tous les paiements', 'All payments', 'كل طرق الدفع'],
  ['Toutes les dates', 'All dates', 'كل التواريخ'],
  ['Aujourd’hui', 'Today', 'اليوم'],
  ['7 derniers jours', 'Last 7 days', 'آخر ٧ أيام'],
  ['30 derniers jours', 'Last 30 days', 'آخر ٣٠ يومًا'],
  ['90 derniers jours', 'Last 90 days', 'آخر ٩٠ يومًا'],
  ['Plus récentes', 'Newest first', 'الأحدث أولًا'],
  ['Plus anciennes', 'Oldest first', 'الأقدم أولًا'],
  ['Montant décroissant', 'Amount · high to low', 'المبلغ · تنازليًا'],
  ['Montant croissant', 'Amount · low to high', 'المبلغ · تصاعديًا'],
  ['Client (A–Z)', 'Customer (A–Z)', 'العميل (أ–ي)'],
  ['Créer la commande', 'Create order', 'إنشاء الطلب'],
  ['Nouvelle commande', 'New order', 'طلب جديد'],
  ['Recherche rapide', 'Quick search', 'بحث سريع'],
  ['Aucun résultat pour', 'No results for', 'لا توجد نتائج لـ'],
  ['Aucune commande trouvée', 'No orders found', 'لم يتم العثور على طلبات'],
  ['Aucun produit trouvé', 'No products found', 'لم يتم العثور على منتجات'],
  ['Aucun client trouvé', 'No customers found', 'لم يتم العثور على عملاء'],
  ['Réinitialiser les filtres', 'Reset filters', 'إعادة تعيين عوامل التصفية'],
  ['Réinitialiser', 'Reset', 'إعادة تعيين'],
  ['Désélectionner', 'Clear selection', 'إلغاء التحديد'],
  ['Annuler', 'Cancel', 'إلغاء'],
  ['Confirmer', 'Confirm', 'تأكيد'],
  ['En attente', 'Pending', 'قيد الانتظار'],
  ['En préparation', 'Processing', 'قيد التجهيز'],
  ['Expédiée', 'Shipped', 'تم الشحن'],
  ['Livrée', 'Delivered', 'تم التسليم'],
  ['Annulée', 'Cancelled', 'ملغي'],
  ['Remboursée', 'Refunded', 'تم رد المبلغ'],
  ['Payée', 'Paid', 'مدفوع'],
  ['Paiement', 'Payment', 'الدفع'],
  ['Moyen de paiement', 'Payment method', 'طريقة الدفع'],
  ['Canal', 'Channel', 'القناة'],
  ['Articles', 'Items', 'المنتجات'],
  ['Nouvelle commande', 'New order', 'طلب جديد'],
  ['Créer la commande ·', 'Create order ·', 'إنشاء الطلب ·'],
  ['Sélectionnez un client dans la liste.', 'Select a customer from the list.', 'اختر عميلًا من القائمة.'],
  ['Ajoutez au moins un article.', 'Add at least one item.', 'أضف منتجًا واحدًا على الأقل.'],
  ['Sous-total', 'Subtotal', 'المجموع الفرعي'],
  ['Livraison', 'Shipping', 'الشحن'],
  ['Livraison standard', 'Standard shipping', 'الشحن العادي'],
  ['Livraison express', 'Express shipping', 'الشحن السريع'],
  ['Retrait en boutique', 'Store pickup', 'الاستلام من المتجر'],
  ['Offerte', 'Free', 'مجاني'],
  ['Remise', 'Discount', 'الخصم'],
  ['Total TTC', 'Total incl. tax', 'الإجمالي شامل الضريبة'],
  ['Franco de port dès', 'Free shipping over', 'شحن مجاني للطلبات فوق'],
  ['Client depuis le', 'Customer since', 'عميل منذ'],
  ['Valeur moyenne', 'Average value', 'متوسط القيمة'],
  ['Taux de réachat', 'Repeat purchase rate', 'معدل تكرار الشراء'],
  ['Nouveaux (30 jours)', 'New (30 days)', 'جدد (٣٠ يومًا)'],
  ['Valeur', 'Lifetime value', 'القيمة الإجمالية'],
  ['Panier moyen', 'Average order value', 'متوسط قيمة الطلب'],
  ['Dernière commande', 'Last order', 'آخر طلب'],
  ['Ville', 'City', 'المدينة'],
  ['Segment', 'Segment', 'الشريحة'],
  ['Fidèle', 'Loyal', 'وفيّ'],
  ['Nouveau', 'New', 'جديد'],
  ['À risque', 'At risk', 'معرّض للفقد'],
  ['Historique des commandes', 'Order history', 'سجل الطلبات'],
  ['Aucune commande pour ce client.', 'No orders for this customer.', 'لا توجد طلبات لهذا العميل.'],
  ['Étiquettes', 'Tags', 'الوسوم'],
  ['Aucune étiquette', 'No tags', 'لا توجد وسوم'],
  ['Notes', 'Notes', 'ملاحظات'],
  ['Enregistrer la note', 'Save note', 'حفظ الملاحظة'],
  ['Ajouter la note', 'Add note', 'إضافة ملاحظة'],
  ['Analyses', 'Analytics', 'التحليلات'],
  ['Chiffre d’affaires mensuel', 'Monthly revenue', 'الإيرادات الشهرية'],
  ['24 derniers mois, avec comparaison à l’année précédente', 'Last 24 months, compared with the previous year', 'آخر ٢٤ شهرًا، مقارنة بالعام السابق'],
  ['Entonnoir de conversion', 'Conversion funnel', 'مسار التحويل'],
  ['Du visiteur à la commande payée', 'From visitor to paid order', 'من الزيارة إلى الطلب المدفوع'],
  ['Sources de trafic', 'Traffic sources', 'مصادر الزيارات'],
  ['Sessions par canal d’acquisition', 'Sessions by acquisition channel', 'الجلسات حسب قناة الاكتساب'],
  ['Ventes par catégorie', 'Sales by category', 'المبيعات حسب الفئة'],
  ['Répartition du chiffre d’affaires', 'Revenue breakdown', 'توزيع الإيرادات'],
  ['Moments de commande', 'Order timing', 'أوقات الطلب'],
  ['Nombre de commandes par jour de la semaine et tranche horaire', 'Orders by weekday and time of day', 'الطلبات حسب يوم الأسبوع والوقت'],
  ['Performance par canal', 'Performance by channel', 'الأداء حسب القناة'],
  ['Chiffre d’affaires, volume et panier moyen', 'Revenue, volume and average order value', 'الإيرادات والحجم ومتوسط قيمة الطلب'],
  ['Part', 'Share', 'الحصة'],
  ['Boutique en ligne', 'Online store', 'المتجر الإلكتروني'],
  ['Boutique physique', 'Physical store', 'المتجر الفعلي'],
  ['Téléphone', 'Phone', 'الهاتف'],
  ['Marketplace', 'Marketplace', 'السوق الإلكتروني'],
  ['Instagram', 'Instagram', 'إنستغرام'],
  ['Enregistrer les paramètres de la boutique', 'Save store settings', 'حفظ إعدادات المتجر'],
  ['Nom de la boutique', 'Store name', 'اسم المتجر'],
  ['Accroche', 'Tagline', 'الشعار'],
  ['E-mail de contact', 'Contact email', 'البريد الإلكتروني للتواصل'],
  ['Téléphone', 'Phone', 'الهاتف'],
  ['Adresse', 'Address', 'العنوان'],
  ['Code postal', 'Postal code', 'الرمز البريدي'],
  ['Taux de TVA (%)', 'VAT rate (%)', 'نسبة ضريبة القيمة المضافة (%)'],
  ['Fuseau horaire', 'Time zone', 'المنطقة الزمنية'],
  ['Boutique', 'Store', 'المتجر'],
  ['Paiements', 'Payments', 'المدفوعات'],
  ['Notifications', 'Notifications', 'الإشعارات'],
  ['Équipe', 'Team', 'الفريق'],
  ['Données', 'Data', 'البيانات'],
  ['Paramètres de livraison enregistrés', 'Shipping settings saved', 'تم حفظ إعدادات الشحن'],
  ['Seuil d’alerte de stock', 'Low-stock threshold', 'حد تنبيه المخزون المنخفض'],
  ['Objectif mensuel (€)', 'Monthly goal (€)', 'الهدف الشهري (€)'],
  ['Franco de port (€)', 'Free-shipping threshold (€)', 'حد الشحن المجاني (€)'],
  ['Livraison standard (€)', 'Standard shipping (€)', 'الشحن العادي (€)'],
  ['Livraison express (€)', 'Express shipping (€)', 'الشحن السريع (€)'],
  ['Carte bancaire', 'Credit card', 'بطاقة ائتمان'],
  ['Virement bancaire', 'Bank transfer', 'تحويل مصرفي'],
  ['Nouvelle commande', 'New order', 'طلب جديد'],
  ['Stock faible', 'Low stock', 'مخزون منخفض'],
  ['Demande de remboursement', 'Refund request', 'طلب استرداد'],
  ['Rapport hebdomadaire', 'Weekly report', 'تقرير أسبوعي'],
  ['Nouvel avis client', 'New customer review', 'تقييم جديد من عميل'],
  ['Inviter un collaborateur', 'Invite a teammate', 'دعوة عضو للفريق'],
  ['Envoyer l’invitation', 'Send invitation', 'إرسال الدعوة'],
  ['Rôle', 'Role', 'الدور'],
  ['Gestionnaire', 'Manager', 'مدير'],
  ['Analyste', 'Analyst', 'محلل'],
  ['Service client', 'Customer support', 'خدمة العملاء'],
  ['Version 1.4', 'Version 1.4', 'الإصدار 1.4'],
  ['Les paramètres sont enregistrés dans votre navigateur.', 'Settings are saved in your browser.', 'يتم حفظ الإعدادات في متصفحك.'],
  ['Réinitialiser les données ?', 'Reset data?', 'إعادة تعيين البيانات؟'],
  ['Cette action est immédiate.', 'This action takes effect immediately.', 'يسري هذا الإجراء فورًا.'],
  ['Période précédente', 'Previous period', 'الفترة السابقة'],
  ['7 jours', '7 days', '٧ أيام'],
  ['30 jours', '30 days', '٣٠ يومًا'],
  ['90 jours', '90 days', '٩٠ يومًا'],
  ['12 mois', '12 months', '١٢ شهرًا'],
  ['Réinitialiser les filtres', 'Reset filters', 'إعادة تعيين عوامل التصفية'],
  ['Version', 'Version', 'الإصدار'],
  ['Maison Ocre · Console boutique · Données de démonstration', 'Maison Ocre · Store console · Demo data', 'ميزون أوكر · لوحة المتجر · بيانات تجريبية'],
  ['Bonjour', 'Good morning', 'صباح الخير'],
  ['Bonsoir', 'Good evening', 'مساء الخير'],
  ['Suivez, préparez et expédiez les commandes de la boutique.', 'Track, prepare and ship orders from your store.', 'تابع الطلبات وجهّزها واشحنها من متجرك.'],
  ['Gérez le catalogue, les prix et les niveaux de stock.', 'Manage your catalog, pricing and inventory levels.', 'أدر الكتالوج والأسعار ومستويات المخزون.'],
  ['Historique d’achat, fidélité et valeur client.', 'Purchase history, loyalty and customer value.', 'سجل الشراء والولاء وقيمة العميل.'],
  ['Performance des ventes, acquisition et comportement d’achat.', 'Sales performance, acquisition and shopping behavior.', 'أداء المبيعات والاكتساب وسلوك الشراء.'],
  ['Configuration de la boutique, de la livraison et de l’équipe.', 'Configure your store, shipping and team.', 'إعداد المتجر والشحن والفريق.'],
  ['Comparaison avec la période précédente', 'Compared with the previous period', 'مقارنة بالفترة السابقة'],
  ['Contre', 'vs.', 'مقابل'],
  ['Commandes à préparer ou à expédier', 'Orders to prepare or ship', 'طلبات بانتظار التجهيز أو الشحن'],
  ['Chiffre d’affaires par canal', 'Revenue by channel', 'الإيرادات حسب القناة'],
  ['Chiffre d’affaires par', 'Revenue by', 'الإيرادات حسب'],
  ['Commandes par', 'Orders by', 'الطلبات حسب'],
  ['Aucune commande en attente. Tout est à jour.', 'No orders are waiting. You are all caught up.', 'لا توجد طلبات معلقة. كل شيء محدّث.'],
  ['Commandes à préparer ou à expédier', 'Orders to prepare or ship', 'طلبات بانتظار التجهيز أو الشحن'],
  ['Seuil : 6 unités', 'Threshold: 6 units', 'الحد: ٦ وحدات'],
  ['Nom, SKU, catégorie…', 'Name, SKU, category…', 'الاسم أو الرمز أو الفئة…'],
  ['Filtrer par catégorie', 'Filter by category', 'تصفية حسب الفئة'],
  ['Filtrer par statut', 'Filter by status', 'تصفية حسب الحالة'],
  ['Filtrer par stock', 'Filter by inventory', 'تصفية حسب المخزون'],
  ['Trier les produits', 'Sort products', 'ترتيب المنتجات'],
  ['Vue liste', 'List view', 'عرض القائمة'],
  ['Vue grille', 'Grid view', 'عرض الشبكة'],
  ['Nom (A–Z)', 'Name (A–Z)', 'الاسم (أ–ي)'],
  ['Prix croissant', 'Price: low to high', 'السعر: من الأقل للأعلى'],
  ['Prix décroissant', 'Price: high to low', 'السعر: من الأعلى للأقل'],
  ['Stock croissant', 'Stock: low to high', 'المخزون: من الأقل للأعلى'],
  ['Meilleures ventes', 'Top sellers', 'الأكثر مبيعًا'],
  ['Nom, e-mail, ville…', 'Name, email, city…', 'الاسم أو البريد أو المدينة…'],
  ['Trier les clients', 'Sort customers', 'ترتيب العملاء'],
  ['Valeur décroissante', 'Value: high to low', 'القيمة: من الأعلى للأقل'],
  ['Nombre de commandes', 'Order count', 'عدد الطلبات'],
  ['Commande récente', 'Most recent order', 'أحدث طلب'],
  ['Nom (A–Z)', 'Name (A–Z)', 'الاسم (أ–ي)'],
  ['N° de commande, client, e-mail, produit…', 'Order no., customer, email, product…', 'رقم الطلب أو العميل أو البريد أو المنتج…'],
  ['Filtrer par canal', 'Filter by channel', 'تصفية حسب القناة'],
  ['Filtrer par moyen de paiement', 'Filter by payment method', 'تصفية حسب طريقة الدفع'],
  ['Filtrer par période', 'Filter by period', 'تصفية حسب الفترة'],
  ['Trier les commandes', 'Sort orders', 'ترتيب الطلبات'],
  ['E-mail', 'Email', 'البريد الإلكتروني'],
  ['Paiement', 'Payment', 'الدفع'],
  ['Tous les statuts', 'All statuses', 'كل الحالات'],
  ['Visa', 'Visa', 'فيزا'],
  ['Virement', 'Bank transfer', 'تحويل مصرفي'],
  ['Plusieurs commandes', 'Multiple orders', 'طلبات متعددة'],
  ['Ajouter une note (préférences, livraison…)', 'Add a note (preferences, delivery…)', 'أضف ملاحظة (التفضيلات، التوصيل…)'],
  ['Ajouter une étiquette…', 'Add a tag…', 'أضف وسمًا…'],
  ['Tasse « Aube »', '“Dawn” cup', 'كوب «الفجر»'],
  ['Luminaires', 'Lighting', 'الإضاءة'],
  ['Céramique', 'Ceramics', 'السيراميك'],
  ['Textile', 'Textiles', 'المنسوجات'],
  ['Arts de la table', 'Tableware', 'أدوات المائدة'],
  ['Mobilier', 'Furniture', 'الأثاث'],
  ['Papeterie', 'Stationery', 'القرطاسية'],
  ['Senteurs', 'Home fragrance', 'العطور المنزلية'],
  ['Appliqué aux prix TTC', 'Applied to tax-inclusive prices', 'يُطبّق على الأسعار شاملة الضريبة'],
  ['Du visiteur à la commande payée', 'From visitor to paid order', 'من الزائر إلى الطلب المدفوع'],
  ['Visites', 'Visits', 'الزيارات'],
  ['Paniers créés', 'Carts created', 'السلال المنشأة'],
  ['Passage en caisse', 'Checkout started', 'بدء إتمام الشراء'],
  ['Commandes payées', 'Paid orders', 'الطلبات المدفوعة'],
  ['Taux de conversion global :', 'Overall conversion rate:', 'معدل التحويل الإجمالي:'],
  ['Recherche Google', 'Google search', 'بحث Google'],
  ['Accès direct', 'Direct traffic', 'زيارات مباشرة'],
  ['Le taux affiché correspond à la conversion de chaque source.', 'The rate shown is the conversion rate for each source.', 'يمثل المعدل المعروض معدل التحويل لكل مصدر.'],
  ['Chiffre d’affaires, volume et panier moyen', 'Revenue, order volume and average order value', 'الإيرادات وحجم الطلبات ومتوسط قيمة الطلب'],
  ['12 derniers mois ·', 'Last 12 months ·', 'آخر ١٢ شهرًا ·'],
  ['Étiquettes', 'Tags', 'الوسوم'],
  ['Aucune étiquette', 'No tags', 'لا توجد وسوم'],
  ['Aucune commande pour ce client.', 'No orders for this customer.', 'لا توجد طلبات لهذا العميل.'],
  ['Aucune note pour ce client.', 'No notes for this customer.', 'لا توجد ملاحظات لهذا العميل.'],
  ['Dernière commande', 'Last order', 'آخر طلب'],
  ['Client', 'Customer', 'العميل'],
  ['Commande passée', 'Order placed', 'تم تقديم الطلب'],
  ['En attente de paiement', 'Awaiting payment', 'بانتظار الدفع'],
  ['Paiement confirmé', 'Payment confirmed', 'تم تأكيد الدفع'],
  ['Colis expédié', 'Order shipped', 'تم شحن الطلب'],
  ['Colis livré', 'Order delivered', 'تم تسليم الطلب'],
  ['Commande annulée', 'Order cancelled', 'تم إلغاء الطلب'],
  ['Remboursement effectué', 'Refund issued', 'تم إصدار استرداد المبلغ'],
  ['Prise en charge par l’atelier', 'Order accepted for processing', 'تم استلام الطلب للتجهيز'],
  ['Créer une commande', 'Create an order', 'إنشاء طلب'],
  ['Saisie manuelle d’une commande téléphone ou boutique.', 'Manually enter a phone or in-store order.', 'أدخل طلبًا يدويًا عبر الهاتف أو من المتجر.'],
  ['Tapez un nom ou un e-mail puis choisissez dans la liste', 'Type a name or email, then select from the list', 'اكتب الاسم أو البريد الإلكتروني ثم اختر من القائمة'],
  ['Ex. Léa Martin', 'e.g. Alex Martin', 'مثال: أحمد محمد'],
  ['Ajouter un article', 'Add an item', 'إضافة منتج'],
  ['Instructions de livraison, remarque…', 'Delivery instructions or a note…', 'تعليمات التوصيل أو ملاحظة…'],
  ['Tous les paiements', 'All payments', 'كل طرق الدفع'],
  ['Annuler cette commande ?', 'Cancel this order?', 'إلغاء هذا الطلب؟'],
  ['Confirmer le remboursement', 'Confirm refund', 'تأكيد استرداد المبلغ'],
  ['Aperçu avant impression ou enregistrement en PDF.', 'Preview before printing or saving as PDF.', 'معاينة قبل الطباعة أو الحفظ بصيغة PDF.'],
  ['Imprimer / PDF', 'Print / PDF', 'طباعة / PDF'],
  ['Imprimer', 'Print', 'طباعة'],
  ['Enregistrer les paramètres de livraison', 'Save shipping settings', 'حفظ إعدادات الشحن'],
  ['Données de démonstration', 'Demo data', 'بيانات تجريبية'],
  ['Réinitialiser les données ?', 'Reset data?', 'إعادة تعيين البيانات؟'],
];

const TO_EN = new Map<string, string>();
const TO_AR = new Map<string, string>();
const TO_FR = new Map<string, string>();
for (const [fr, en, ar] of PHRASES) {
  TO_EN.set(fr, en);
  TO_AR.set(fr, ar);
  TO_FR.set(en, fr);
  TO_FR.set(ar, fr);
}

const MAPS: Record<Language, Map<string, string>> = {
  fr: TO_FR,
  en: TO_EN,
  ar: TO_AR,
};

const textSources = new WeakMap<Text, string>();
const textOutputs = new WeakMap<Text, string>();

function canonical(value: string): string {
  return TO_FR.get(value) ?? value;
}

function translateValue(value: string, language: Language): string {
  if (!value.trim()) return value;
  const leading = value.match(/^\s*/)?.[0] ?? '';
  const trailing = value.match(/\s*$/)?.[0] ?? '';
  const core = value.slice(leading.length, value.length - trailing.length);
  const source = canonical(core);
  if (language === 'fr') return `${leading}${source}${trailing}`;
  const mapped = MAPS[language].get(source);
  if (mapped) return `${leading}${mapped}${trailing}`;

  const digits = (n: string) => (language === 'ar' ? new Intl.NumberFormat('ar', { useGrouping: false }).format(Number(n)) : n);
  let match = source.match(/^(\d+) commandes en attente de traitement aujourd’hui\.$/);
  if (match) {
    const count = digits(match[1]);
    const translated = language === 'ar'
      ? `${count} طلبات بانتظار المعالجة اليوم.`
      : `${count} orders waiting to be processed today.`;
    return `${leading}${translated}${trailing}`;
  }
  match = source.match(/^(\d+) articles? vendus$/);
  if (match) {
    const translated = language === 'ar'
      ? `${digits(match[1])} منتجًا مباعًا`
      : `${match[1]} items sold`;
    return `${leading}${translated}${trailing}`;
  }
  match = source.match(/^(\d+) articles? · (.+)$/);
  if (match) {
    const channel = canonical(match[2]);
    const translatedChannel = MAPS[language].get(channel) ?? match[2];
    const translated = language === 'ar'
      ? `${digits(match[1])} منتجات · ${translatedChannel}`
      : `${match[1]} items · ${translatedChannel}`;
    return `${leading}${translated}${trailing}`;
  }
  match = source.match(/^contre\s+(.+)$/i);
  if (match) {
    const translated = language === 'ar' ? `مقابل ${match[1]}` : `vs. ${match[1]}`;
    return `${leading}${translated}${trailing}`;
  }
  match = source.match(/^il y a (\d+) (min|h|j|mois)$/);
  if (match) {
    const n = digits(match[1]);
    const units: Record<string, [string, string]> = {
      min: ['min ago', 'دقيقة مضت'],
      h: ['h ago', 'ساعة مضت'],
      j: ['days ago', 'أيام مضت'],
      mois: ['months ago', 'أشهر مضت'],
    };
    const [en, ar] = units[match[2]];
    return `${leading}${language === 'ar' ? `${n} ${ar}` : `${n} ${en}`}${trailing}`;
  }
  match = source.match(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) (\d{1,2}) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (\d{4})$/i);
  if (match) {
    const weekdays: Record<string, [string, string]> = {
      lundi: ['Monday', 'الاثنين'], mardi: ['Tuesday', 'الثلاثاء'], mercredi: ['Wednesday', 'الأربعاء'],
      jeudi: ['Thursday', 'الخميس'], vendredi: ['Friday', 'الجمعة'], samedi: ['Saturday', 'السبت'],
      dimanche: ['Sunday', 'الأحد'],
    };
    const months: Record<string, [string, string]> = {
      janvier: ['January', 'يناير'], février: ['February', 'فبراير'], mars: ['March', 'مارس'],
      avril: ['April', 'أبريل'], mai: ['May', 'مايو'], juin: ['June', 'يونيو'],
      juillet: ['July', 'يوليو'], août: ['August', 'أغسطس'], septembre: ['September', 'سبتمبر'],
      octobre: ['October', 'أكتوبر'], novembre: ['November', 'نوفمبر'], décembre: ['December', 'ديسمبر'],
    };
    const [weekdayEn, weekdayAr] = weekdays[match[1].toLowerCase()];
    const [monthEn, monthAr] = months[match[3].toLowerCase()];
    const translated = language === 'ar'
      ? `${weekdayAr}، ${digits(match[2])} ${monthAr} ${digits(match[4])}`
      : `${weekdayEn}, ${monthEn} ${match[2]}, ${match[4]}`;
    return `${leading}${translated}${trailing}`;
  }
  match = source.match(/^(\d+) (janv\.|févr\.|mars|avr\.|mai|juin|juil\.|août|sept\.|oct\.|nov\.|déc\.)$/i);
  if (match) {
    const months: Record<string, [string, string]> = {
      'janv.': ['Jan', 'يناير'], 'févr.': ['Feb', 'فبراير'], mars: ['Mar', 'مارس'],
      'avr.': ['Apr', 'أبريل'], mai: ['May', 'مايو'], juin: ['Jun', 'يونيو'],
      'juil.': ['Jul', 'يوليو'], août: ['Aug', 'أغسطس'], 'sept.': ['Sep', 'سبتمبر'],
      'oct.': ['Oct', 'أكتوبر'], 'nov.': ['Nov', 'نوفمبر'], 'déc.': ['Dec', 'ديسمبر'],
    };
    const [en, ar] = months[match[2].toLowerCase()];
    return `${leading}${language === 'ar' ? `${digits(match[1])} ${ar}` : `${en} ${match[1]}`}${trailing}`;
  }
  return `${leading}${core}${trailing}`;
}

function translateTextNode(node: Text, language: Language): void {
  const current = node.data;
  let source = textSources.get(node);
  const previousOutput = textOutputs.get(node);
  if (source === undefined || (current !== previousOutput && current !== source)) {
    source = current;
    textSources.set(node, source);
  }
  const next = translateValue(source, language);
  textOutputs.set(node, next);
  if (next !== current) node.data = next;
}

function translateTree(root: Node, language: Language): void {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text, language);
    return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('script, style, textarea, input, [contenteditable="true"]')) continue;
    translateTextNode(node as Text, language);
  }
  if (root instanceof Element) {
    const elements = [root, ...Array.from(root.querySelectorAll('*'))];
    for (const element of elements) {
      for (const attr of ['placeholder', 'aria-label', 'title', 'aria-description']) {
        const value = element.getAttribute(attr);
        if (value) {
          const next = translateValue(value, language);
          if (next !== value) element.setAttribute(attr, next);
        }
      }
    }
  }
}

interface LocaleValue {
  language: Language;
  setLanguage: (language: Language) => void;
  direction: 'ltr' | 'rtl';
}

const LocaleContext = createContext<LocaleValue | null>(null);

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ar' || saved === 'fr') return saved;
  } catch {
    // Keep the original French interface if storage is unavailable.
  }
  return 'fr';
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const direction = language === 'ar' ? 'rtl' : 'ltr';

  const apply = useCallback((lang: Language) => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    translateTree(html, lang);
  }, []);

  useEffect(() => {
    apply(language);
    try {
      localStorage.setItem(KEY, language);
    } catch {
      // Language remains active for the current session.
    }
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'attributes' && record.target instanceof Element) {
          const attr = record.attributeName;
          if (attr && ['placeholder', 'aria-label', 'title', 'aria-description'].includes(attr)) {
            const value = record.target.getAttribute(attr);
            if (value) {
              const next = translateValue(value, language);
              if (next !== value) record.target.setAttribute(attr, next);
            }
          }
        }
        if (record.type === 'characterData' && record.target.nodeType === Node.TEXT_NODE) {
          translateTextNode(record.target as Text, language);
        }
        for (const added of Array.from(record.addedNodes)) translateTree(added, language);
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['placeholder', 'aria-label', 'title', 'aria-description'],
    });
    return () => observer.disconnect();
  }, [apply, language]);

  const value = useMemo<LocaleValue>(() => ({ language, setLanguage, direction }), [language, direction]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleValue {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale doit être utilisé dans un LocaleProvider');
  return context;
}
