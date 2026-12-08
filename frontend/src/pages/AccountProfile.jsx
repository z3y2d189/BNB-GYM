import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import { apiFetch, resolveApiAssetUrl } from '../api/client';
import AuthShell from '../components/AuthShell';
import ConfirmDialog from '../components/ConfirmDialog';
import ProfileCompletionNotice from '../components/ProfileCompletionNotice';
import { getMissingProfileFields } from '../utils/profile';

export default function AccountProfile() {
  const { user, updateProfile, logout } = useAuth();
  const { lang, t } = useSettings();
  const navigate = useNavigate();
  const ar = lang === 'ar';
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(() => (
    user?.profile_photo_url ? resolveApiAssetUrl(user.profile_photo_url) : ''
  ));
  const missing = getMissingProfileFields(user);

  useEffect(() => {
    if (!photoPreview.startsWith('blob:')) return undefined;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const selectProfilePhoto = (event) => {
    const file = event.target.files?.[0] ?? null;
    setPhotoError('');
    setError('');
    setNotice('');

    if (!file) {
      setProfilePhoto(null);
      setPhotoPreview(user?.profile_photo_url ? resolveApiAssetUrl(user.profile_photo_url) : '');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError(ar ? 'اختار صورة بصيغة JPG أو PNG أو WebP.' : 'Choose a JPG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size === 0) {
      setPhotoError(ar ? 'الصورة المختارة فارغة، اختار صورة تانية.' : 'The selected image is empty. Choose another image.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError(ar ? 'حجم الصورة لازم يكون 5 ميجابايت أو أقل.' : 'The image must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    setProfilePhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const submitProfile = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const profile = {
        name: String(form.get('name')).trim(),
        phone: String(form.get('phone')).trim(),
        height: Number(form.get('height')),
        weight: Number(form.get('weight')),
      };

      if (profilePhoto) {
        const multipartProfile = new FormData();
        Object.entries(profile).forEach(([key, value]) => multipartProfile.append(key, String(value)));
        multipartProfile.append('_method', 'PATCH');
        multipartProfile.append('profile_photo', profilePhoto);
        const updatedUser = await updateProfile(multipartProfile);
        if (!updatedUser?.profile_photo_url) {
          setPhotoError(ar
            ? 'تم حفظ بيانات الملف، لكن الخادم لم يؤكد حفظ الصورة بعد. يلزم أن يدعم API الحقل profile_photo ويرجع profile_photo_url.'
            : 'Your profile details were saved, but the server did not confirm the photo yet. The API must accept profile_photo and return profile_photo_url.');
          return;
        }
        setProfilePhoto(null);
        setPhotoPreview(resolveApiAssetUrl(updatedUser.profile_photo_url));
      } else {
        await updateProfile(profile);
      }

      setNotice(ar ? 'تم حفظ بياناتك وتحديث ملفك الشخصي.' : 'Your profile has been updated.');
    } catch (requestError) {
      const validationMessage = requestError.errors && Object.values(requestError.errors).flat()[0];
      if (requestError.errors?.profile_photo) {
        setPhotoError(validationMessage || (ar ? 'مقدرناش نرفع الصورة. اختار ملف صورة تاني.' : 'Could not upload the photo. Choose another image.'));
      } else {
        setError(validationMessage || requestError.message || (ar ? 'مقدرناش نحفظ بياناتك.' : 'Could not save your profile.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    setError('');
    setDeleting(true);
    try {
      await apiFetch('/auth/account', { method: 'DELETE' });
      await logout();
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش نحذف الحساب.' : 'Could not delete the account.'));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const title = ar ? 'إعدادات الحساب' : 'Account settings';
  const fieldWarning = (field) => missing.includes(field) && (
    <small className="profile-field-warning">{ar ? 'الحقل ده مطلوب لإكمال ملفك.' : 'This field is required to complete your profile.'}</small>
  );

  return (
    <AuthShell kicker={t.auth.kicker} title={title} intro={ar ? 'حدّث بياناتك عشان تتابع اشتراكك وتتواصل مع المدرب.' : 'Keep your details up to date for memberships and trainer requests.'} backTo={user?.role === 'trainer' ? '/trainer/dashboard' : user?.role === 'admin' ? '/admin/dashboard' : '/dashboard'} backLabel={ar ? 'العودة للوحة التحكم' : 'Back to dashboard'}>
      <ProfileCompletionNotice />
      {missing.length === 0 && (
        <p className="profile-complete-banner" role="status">{ar ? 'ملفك الشخصي مكتمل، تقدر تستخدم كل خدمات العضوية والتدريب.' : 'Your profile is complete and ready for memberships and training.'}</p>
      )}
      <form className="auth-form profile-edit-form" onSubmit={submitProfile}>
        <fieldset className="profile-photo-field" disabled={saving}>
          <legend>{ar ? 'صورة الملف الشخصي' : 'Profile photo'}</legend>
          <div className="profile-photo-control">
            <div className="profile-photo-preview" aria-live="polite">
              {photoPreview
                ? <img src={photoPreview} alt={ar ? 'معاينة صورة الملف الشخصي' : 'Profile photo preview'} />
                : <span aria-hidden="true">{user?.name?.trim().charAt(0).toUpperCase()}</span>}
            </div>
            <div className="profile-photo-input">
              <label htmlFor="profile-photo">{ar ? 'اختار صورة' : 'Choose a photo'}</label>
              <input
                id="profile-photo"
                name="profile_photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={selectProfilePhoto}
              />
              <small>{ar ? 'JPG أو PNG أو WebP، بحد أقصى 5 ميجابايت.' : 'JPG, PNG, or WebP, up to 5 MB.'}</small>
            </div>
          </div>
          {photoError && <p className="auth-notice" role="alert">{photoError}</p>}
        </fieldset>
        <label>{ar ? 'الاسم' : 'Name'}
          {fieldWarning('name')}
          <input name="name" autoComplete="name" maxLength="120" required defaultValue={user?.name ?? ''} />
        </label>
        <label>{ar ? 'رقم الهاتف' : 'Phone number'}
          {fieldWarning('phone')}
          <input name="phone" type="tel" autoComplete="tel" maxLength="30" required defaultValue={user?.phone ?? ''} />
        </label>
        <div className="profile-measurements">
          <label>{ar ? 'الطول (سم)' : 'Height (cm)'}
            {fieldWarning('height')}
            <input name="height" type="number" min="50" max="300" step="0.1" required defaultValue={user?.height ?? ''} />
          </label>
          <label>{ar ? 'الوزن (كجم)' : 'Weight (kg)'}
            {fieldWarning('weight')}
            <input name="weight" type="number" min="20" max="500" step="0.1" required defaultValue={user?.weight ?? ''} />
          </label>
        </div>
        <p className="profile-measurement-note">{ar ? 'الطول من 50 إلى 300 سم، والوزن من 20 إلى 500 كجم.' : 'Height must be 50–300 cm and weight 20–500 kg.'}</p>
        <button className="btn btn-primary auth-submit" type="submit" disabled={saving}>{saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ البيانات' : 'Save changes')}</button>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-notice" role="alert">{error}</p>}
      </form>

      {user?.role !== 'admin' && (
        <section className="account-danger-zone">
          <h2>{ar ? 'حذف الحساب' : 'Delete account'}</h2>
          <p>{ar ? 'هنخفي بياناتك التعريفية، وقد نحتفظ بسجلات الاشتراكات المطلوبة للسجلات المالية.' : 'Your identifying details will be anonymized. Subscription records may be retained for accounting.'}</p>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>{ar ? 'حذف حسابي' : 'Delete my account'}</button>
        </section>
      )}
      <ConfirmDialog
        open={confirmDelete}
        title={ar ? 'تأكيد حذف الحساب' : 'Confirm account deletion'}
        message={ar
          ? 'سيتم إخفاء اسمك وبيانات الاتصال والقياسات وإلغاء جلسات الدخول. قد تظل سجلات الاشتراك محفوظة. هل تريد المتابعة؟'
          : 'Your name, contact details, and measurements will be anonymized and your sessions revoked. Subscription records may remain. Continue?'}
        confirmLabel={ar ? 'تأكيد الحذف' : 'Delete account'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
        onConfirm={deleteAccount}
        onCancel={() => setConfirmDelete(false)}
        busy={deleting}
        danger
      />
      {user?.role === 'admin' && <p className="auth-switch"><Link to="/admin/dashboard">{ar ? 'العودة للوحة الأدمن' : 'Back to admin dashboard'}</Link></p>}
    </AuthShell>
  );
}
