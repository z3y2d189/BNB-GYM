import { useEffect, useState } from 'react';
import useSettings from '../../hooks/useSettings';
import { apiFetch, resolveApiAssetUrl } from '../../api/client';
import { formatPrice } from '../../data/plans';
import LoadingState from '../LoadingState';
import ConfirmDialog from '../ConfirmDialog';

function firstError(error, fallback) {
  const validationMessage = error.errors && Object.values(error.errors)
    .flat()
    .find((message) => typeof message === 'string');

  return validationMessage || error.message || fallback;
}

export default function StoreProductManager() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const activeCategories = categories.filter((category) => category.is_active);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch('/admin/store/products'),
      apiFetch('/admin/store/categories'),
    ])
      .then(([productsData, categoriesData]) => {
        if (cancelled) return;
        setProducts(productsData.products);
        setCategories(categoriesData.categories);
        setLoadError('');
      })
      .catch(() => {
        if (!cancelled) setLoadError(ar
          ? 'مقدرناش نحمّل منتجات المتجر وتصنيفاته.'
          : 'Could not load store products and categories.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar, reloadKey]);

  useEffect(() => () => {
    if (imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const saveCategory = async (event) => {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name) return;

    setCategoryError('');
    setNotice('');
    setCategorySaving(true);
    try {
      const path = editingCategory
        ? `/admin/store/categories/${editingCategory.id}`
        : '/admin/store/categories';
      const data = await apiFetch(path, {
        method: editingCategory ? 'PATCH' : 'POST',
        body: { name },
      });
      setCategories((current) => (editingCategory
        ? current.map((item) => item.id === data.category.id ? data.category : item)
        : [...current, data.category]).sort((a, b) => a.name.localeCompare(b.name)));
      setCategoryName('');
      setEditingCategory(null);
      setNotice(ar ? 'تم حفظ التصنيف.' : 'Category saved.');
    } catch (error) {
      setCategoryError(firstError(error, ar ? 'مقدرناش نحفظ التصنيف.' : 'Could not save the category.'));
    } finally {
      setCategorySaving(false);
    }
  };

  const toggleCategory = async (category) => {
    setCategoryError('');
    try {
      const data = await apiFetch(`/admin/store/categories/${category.id}`, {
        method: 'PATCH',
        body: { is_active: !category.is_active },
      });
      setCategories((current) => current.map((item) => item.id === category.id ? data.category : item));
    } catch (error) {
      setCategoryError(firstError(error, ar ? 'مقدرناش نحدّث التصنيف.' : 'Could not update category.'));
    }
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setFormError('');
    setNotice('');
    setSaving(true);

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (!imageFile) form.delete('image');
    form.set('is_active', formElement.elements.is_active.checked ? '1' : '0');

    try {
      const path = editingProduct ? `/admin/store/products/${editingProduct.id}` : '/admin/store/products';
      if (editingProduct) form.set('_method', 'PATCH');
      const data = await apiFetch(path, { method: 'POST', body: form });
      setProducts((current) => (editingProduct
        ? current.map((product) => product.id === data.product.id ? data.product : product)
        : [data.product, ...current]));
      setEditingProduct(null);
      setImageFile(null);
      setImagePreview('');
      formElement.reset();
      setNotice(ar ? 'تم حفظ المنتج.' : 'Product saved.');
    } catch (error) {
      setFormError(firstError(error, ar ? 'مقدرناش نحفظ المنتج.' : 'Could not save the product.'));
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    if (file && file.size > 5 * 1024 * 1024) {
      setFormError(ar ? 'حجم الصورة لازم يكون 5 ميجابايت أو أقل.' : 'The image must be 5 MB or smaller.');
      event.target.value = '';
      setImageFile(null);
      setImagePreview(editingProduct?.image_url ? resolveApiAssetUrl(editingProduct.image_url) : '');
      return;
    }

    setFormError('');
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : (editingProduct?.image_url ? resolveApiAssetUrl(editingProduct.image_url) : ''));
  };

  const startEditingProduct = (product) => {
    setEditingProduct(product);
    setImageFile(null);
    setImagePreview(product.image_url ? resolveApiAssetUrl(product.image_url) : '');
    setFormError('');
    setNotice('');
  };

  const cancelProductEdit = () => {
    setEditingProduct(null);
    setImageFile(null);
    setImagePreview('');
    setFormError('');
  };

  const deleteProduct = async () => {
    if (!pendingDelete) return;
    setSaving(true);
    setFormError('');
    try {
      await apiFetch(`/admin/store/products/${pendingDelete.id}`, { method: 'DELETE' });
      setProducts((current) => current.filter((product) => product.id !== pendingDelete.id));
      if (editingProduct?.id === pendingDelete.id) cancelProductEdit();
      setPendingDelete(null);
    } catch (error) {
      setFormError(firstError(error, ar ? 'مقدرناش نحذف المنتج.' : 'Could not delete the product.'));
      setPendingDelete(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="dashboard-card admin-products-card">
      <div className="admin-products-heading">
        <div>
          <div className="section-kicker">{ar ? 'إدارة المتجر' : 'STORE MANAGEMENT'}</div>
          <h2>{ar ? 'منتجات المتجر' : 'Store products'}</h2>
          <p>{ar ? 'أضف المنتجات والصور والتصنيفات التي تظهر في المتجر.' : 'Manage products, images, categories, prices, and stock.'}</p>
        </div>
        <span className="admin-product-count">{products.length}</span>
      </div>

      {loadError ? (
        <div className="store-admin-error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="btn btn-outline" onClick={() => {
            setLoadError('');
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}>{ar ? 'إعادة المحاولة' : 'Try again'}</button>
        </div>
      ) : loading ? (
        <LoadingState message={ar ? 'جاري تحميل منتجات المتجر…' : 'Loading store products…'} />
      ) : (
        <div className="admin-products-layout">
          <div className="admin-product-forms">
            <form className="admin-product-form" onSubmit={saveProduct} key={editingProduct?.id ?? 'new-product'}>
              <h3>{editingProduct ? (ar ? 'تعديل منتج' : 'Edit product') : (ar ? 'إضافة منتج' : 'Add a product')}</h3>
              <label>
                {ar ? 'اسم المنتج' : 'Product name'}
                <input name="name" type="text" maxLength="180" required defaultValue={editingProduct?.name ?? ''} />
              </label>
              <label>
                {ar ? 'نوع المنتج' : 'Product type'}
                <select name="category_id" required defaultValue={editingProduct?.category_id ?? ''}>
                  <option value="" disabled>{ar ? 'اختار تصنيف' : 'Select a category'}</option>
                  {activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <label>
                {ar ? 'تفاصيل المنتج' : 'Product details'}
                <textarea name="description" rows="4" maxLength="5000" defaultValue={editingProduct?.description ?? ''} />
              </label>
              <div className="admin-product-number-fields">
                <label>{ar ? 'السعر (جنيه)' : 'Price (EGP)'}
                  <input name="price" type="number" min="0.01" max="99999999.99" step="0.01" required defaultValue={editingProduct?.price ?? ''} />
                </label>
                <label>{ar ? 'الكمية المتاحة' : 'Stock quantity'}
                  <input name="stock" type="number" min="0" max="1000000" step="1" required defaultValue={editingProduct?.stock ?? ''} />
                </label>
              </div>
              <label>
                {ar ? 'صورة المنتج' : 'Product image'}
                <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!editingProduct} onChange={handleImageChange} />
                <small className="admin-form-hint">{editingProduct
                  ? (ar ? 'JPG أو PNG أو WebP، حتى 5 ميجابايت. اتركه فارغًا للاحتفاظ بالصورة الحالية.' : 'JPG, PNG, or WebP, up to 5 MB. Leave empty to keep the current image.')
                  : (ar ? 'JPG أو PNG أو WebP، بحد أقصى 5 ميجابايت.' : 'JPG, PNG, or WebP, up to 5 MB.')}</small>
              </label>
              {imagePreview && <div className="admin-product-image-preview"><img src={imagePreview} alt={ar ? 'معاينة صورة المنتج' : 'Product image preview'} /></div>}
              <label className="admin-checkbox-label">
                <input type="checkbox" name="is_active" defaultChecked={editingProduct?.is_active ?? true} />
                {ar ? 'عرض المنتج في المتجر' : 'Show product in store'}
              </label>
              {formError && <p className="payment-error" role="alert">{formError}</p>}
              {notice && <p className="admin-product-notice" role="status">{notice}</p>}
              <button className="btn btn-primary dashboard-submit" type="submit" disabled={saving || activeCategories.length === 0}>
                {saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : editingProduct ? (ar ? 'حفظ التعديلات' : 'Save changes') : (ar ? 'إضافة المنتج' : 'Add product')}
              </button>
              {editingProduct && <button className="btn btn-outline" type="button" onClick={cancelProductEdit}>{ar ? 'إلغاء التعديل' : 'Cancel edit'}</button>}
              {activeCategories.length === 0 && <p className="admin-form-hint">{ar ? 'أضف تصنيفًا نشطًا أولًا قبل إضافة المنتجات.' : 'Add an active category before adding products.'}</p>}
            </form>

            <form className="admin-category-form" onSubmit={saveCategory}>
              <h3>{editingCategory ? (ar ? 'تعديل تصنيف' : 'Edit category') : (ar ? 'إضافة تصنيف' : 'Add a category')}</h3>
              <label>
                {ar ? 'اسم النوع أو التصنيف' : 'Type or category name'}
                <input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} maxLength="80" required />
              </label>
              {categoryError && <p className="payment-error" role="alert">{categoryError}</p>}
              <button className="btn btn-outline" type="submit" disabled={categorySaving}>
                {categorySaving ? (ar ? 'جاري الحفظ…' : 'Saving…') : editingCategory ? (ar ? 'حفظ التصنيف' : 'Save category') : (ar ? 'إضافة التصنيف' : 'Add category')}
              </button>
              {editingCategory && <button type="button" className="btn btn-outline" onClick={() => { setEditingCategory(null); setCategoryName(''); }}>{ar ? 'إلغاء التعديل' : 'Cancel edit'}</button>}
              {categories.length > 0 && (
                <ul className="admin-category-list">
                  {categories.map((category) => (
                    <li key={category.id}>
                      <span>{category.name}</span>
                      <span className={`role-status ${category.is_active ? 'role-status-active' : 'role-status-suspended'}`}>{category.is_active ? (ar ? 'نشط' : 'Active') : (ar ? 'مخفي' : 'Hidden')}</span>
                      <button type="button" className="text-button" onClick={() => { setEditingCategory(category); setCategoryName(category.name); }}>{ar ? 'تعديل' : 'Edit'}</button>
                      <button type="button" className="text-button" onClick={() => toggleCategory(category)}>{category.is_active ? (ar ? 'إخفاء' : 'Hide') : (ar ? 'تفعيل' : 'Activate')}</button>
                    </li>
                  ))}
                </ul>
              )}
            </form>
          </div>

          <div className="admin-products-list">
            <h3>{ar ? 'المنتجات المضافة' : 'Added products'}</h3>
            {products.length === 0 ? (
              <p className="store-admin-empty">{ar ? 'لسه مفيش منتجات مضافة.' : 'No products have been added yet.'}</p>
            ) : (
              <div className="admin-product-list">
                {products.map((product) => (
                  <article className="admin-product-row" key={product.id}>
                    <div className="admin-product-thumb">
                      {product.image_url ? <img src={resolveApiAssetUrl(product.image_url)} alt="" loading="lazy" /> : <span aria-hidden="true">ϟ</span>}
                    </div>
                    <div className="admin-product-info">
                      <strong>{product.name}</strong>
                      <small>{product.category || (ar ? 'بدون تصنيف' : 'Uncategorized')}</small>
                    </div>
                    <div className="admin-product-meta">
                      <strong>{formatPrice(product.price, lang)}</strong>
                      <small>{product.stock} {ar ? 'متاح' : 'in stock'}</small>
                    </div>
                    <span className={`role-status ${product.is_active && product.stock > 0 ? 'role-status-active' : 'role-status-suspended'}`}>
                      {product.is_active && product.stock > 0 ? (ar ? 'متاح' : 'Active') : (ar ? 'غير متاح' : 'Unavailable')}
                    </span>
                    <div className="admin-product-actions">
                      <button type="button" className="text-button" onClick={() => startEditingProduct(product)}>{ar ? 'تعديل' : 'Edit'}</button>
                      <button type="button" className="text-button danger-text" onClick={() => setPendingDelete(product)} disabled={saving}>{ar ? 'حذف' : 'Delete'}</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={ar ? 'حذف المنتج' : 'Delete product'}
        message={pendingDelete ? (ar ? `هل تريد حذف "${pendingDelete.name}" من المتجر؟` : `Delete "${pendingDelete.name}" from the store?`) : ''}
        confirmLabel={ar ? 'حذف المنتج' : 'Delete product'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
        onConfirm={deleteProduct}
        onCancel={() => setPendingDelete(null)}
        busy={saving}
        danger
      />
    </section>
  );
}
