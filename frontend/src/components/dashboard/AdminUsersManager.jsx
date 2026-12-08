import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import useSettings from '../../hooks/useSettings';
import ConfirmDialog from '../ConfirmDialog';
import LoadingState from '../LoadingState';

const STATUSES = ['pending', 'approved', 'rejected', 'suspended'];

export default function AdminUsersManager() {
  const { lang } = useSettings();
  const ar = lang === 'ar';
  const [role, setRole] = useState('member');
  const [status, setStatus] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const fetchUsers = useCallback(() => {
    const params = new URLSearchParams({ role });
    if (status) params.set('status', status);
    return apiFetch(`/admin/users?${params}`);
  }, [role, status]);

  useEffect(() => {
    let cancelled = false;
    fetchUsers()
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
        setLoading(false);
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError.message || (ar ? 'مقدرناش نحمّل الحسابات.' : 'Could not load accounts.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ar, fetchUsers]);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchUsers();
      setUsers(data.users);
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش نحمّل الحسابات.' : 'Could not load accounts.'));
    } finally {
      setLoading(false);
    }
  };

  const runAction = async () => {
    if (!pendingAction) return;
    const { user, action, value } = pendingAction;
    setWorkingId(user.id);
    setError('');
    try {
      if (action === 'role') {
        await apiFetch(`/admin/users/${user.id}/role`, { method: 'PATCH', body: { role: value } });
      } else if (action === 'delete') {
        await apiFetch(`/admin/users/${user.id}`, { method: 'DELETE' });
      } else {
        await apiFetch(`/admin/users/${user.id}/${action}`, { method: 'PATCH' });
      }
      setPendingAction(null);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message || (ar ? 'مقدرناش ننفّذ الإجراء.' : 'Could not complete the action.'));
    } finally {
      setWorkingId(null);
    }
  };

  const labels = {
    pending: ar ? 'بانتظار الموافقة' : 'Pending',
    approved: ar ? 'مفعل' : 'Approved',
    rejected: ar ? 'مرفوض' : 'Rejected',
    suspended: ar ? 'موقوف' : 'Suspended',
  };
  const actionLabels = {
    approve: ar ? 'الموافقة' : 'Approve',
    reject: ar ? 'الرفض' : 'Reject',
    suspend: ar ? 'إيقاف الحساب' : 'Suspend account',
    reactivate: ar ? 'إعادة التفعيل' : 'Reactivate',
    delete: ar ? 'حذف الحساب' : 'Delete account',
    role: ar ? 'تغيير الدور' : 'Change role',
  };

  return (
    <section className="dashboard-card admin-users-card">
      <div className="admin-section-heading">
        <div>
          <div className="section-kicker">{ar ? 'إدارة الحسابات' : 'ACCOUNT MANAGEMENT'}</div>
          <h2>{ar ? 'الأعضاء والمدربون' : 'Members and trainers'}</h2>
        </div>
        <div className="admin-filters">
          <label>
            <span>{ar ? 'الدور' : 'Role'}</span>
            <select value={role} onChange={(event) => {
              setLoading(true);
              setError('');
              setRole(event.target.value);
            }}>
              <option value="member">{ar ? 'الأعضاء' : 'Members'}</option>
              <option value="trainer">{ar ? 'المدربون' : 'Trainers'}</option>
            </select>
          </label>
          <label>
            <span>{ar ? 'الحالة' : 'Status'}</span>
            <select value={status} onChange={(event) => {
              setLoading(true);
              setError('');
              setStatus(event.target.value);
            }}>
              <option value="">{ar ? 'كل الحالات' : 'All statuses'}</option>
              {STATUSES.map((item) => <option value={item} key={item}>{labels[item]}</option>)}
            </select>
          </label>
        </div>
      </div>
      {error && <p className="payment-error" role="alert">{error}</p>}
      {loading ? <LoadingState message={ar ? 'جاري تحميل الحسابات…' : 'Loading accounts…'} /> : users.length === 0 ? (
        <div className="empty-state">{ar ? 'لا توجد حسابات تطابق الفلاتر المختارة.' : 'No accounts match the selected filters.'}</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{ar ? 'الحساب' : 'Account'}</th>
                <th>{ar ? 'الهاتف' : 'Phone'}</th>
                <th>{ar ? 'الحالة' : 'Status'}</th>
                <th>{ar ? 'الإجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td><strong>{user.name}</strong><small>{user.email}</small></td>
                  <td dir="ltr">{user.phone || '—'}</td>
                  <td><span className={`role-status role-status-${user.status}`}>{labels[user.status] || user.status}</span></td>
                  <td>
                    <div className="admin-row-actions">
                      {user.status === 'pending' && (
                        <>
                          <button type="button" className="btn btn-primary" disabled={workingId === user.id} onClick={() => setPendingAction({ user, action: 'approve' })}>{ar ? 'موافقة' : 'Approve'}</button>
                          <button type="button" className="btn btn-outline" disabled={workingId === user.id} onClick={() => setPendingAction({ user, action: 'reject' })}>{ar ? 'رفض' : 'Reject'}</button>
                        </>
                      )}
                      {user.status === 'approved' && (
                        <button type="button" className="btn btn-outline" disabled={workingId === user.id} onClick={() => setPendingAction({ user, action: 'suspend' })}>{ar ? 'إيقاف' : 'Suspend'}</button>
                      )}
                      {['rejected', 'suspended'].includes(user.status) && (
                        <button type="button" className="btn btn-primary" disabled={workingId === user.id} onClick={() => setPendingAction({ user, action: 'reactivate' })}>{ar ? 'إعادة تفعيل' : 'Reactivate'}</button>
                      )}
                      <button type="button" className="btn btn-outline" disabled={workingId === user.id} onClick={() => setPendingAction({ user, action: 'role', value: role === 'member' ? 'trainer' : 'member' })}>
                        {role === 'member' ? (ar ? 'تحويل لمدرب' : 'Make trainer') : (ar ? 'إرجاع لعضو' : 'Make member')}
                      </button>
                      <button type="button" className="btn btn-danger btn-small" disabled={workingId === user.id} onClick={() => setPendingAction({ user, action: 'delete' })}>{ar ? 'حذف' : 'Delete'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction ? actionLabels[pendingAction.action] : ''}
        message={pendingAction
          ? (pendingAction.action === 'role'
            ? (ar
              ? `هل تريد تغيير دور ${pendingAction.user.name}؟ سيتطلب منه تسجيل الدخول مرة أخرى.`
              : `Change ${pendingAction.user.name}'s role? They will need to sign in again.`)
            : pendingAction.action === 'delete'
              ? (ar
                ? `هل تريد حذف حساب ${pendingAction.user.name}؟ ستُخفى بياناته التعريفية وتُحفظ السجلات المرتبطة به.`
                : `Delete ${pendingAction.user.name}'s account? Identifying details will be anonymized and related records retained.`)
              : (ar
                ? `هل تريد ${actionLabels[pendingAction.action]} حساب ${pendingAction.user.name}؟`
                : `${actionLabels[pendingAction.action]} ${pendingAction.user.name}'s account?`))
          : ''}
        confirmLabel={pendingAction ? actionLabels[pendingAction.action] : ''}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
        onConfirm={runAction}
        onCancel={() => setPendingAction(null)}
        busy={Boolean(workingId)}
        danger={pendingAction?.action === 'delete' || pendingAction?.action === 'suspend'}
      />
    </section>
  );
}
