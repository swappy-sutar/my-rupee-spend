import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AddMomentForm } from '../../components/intimacy/AddMomentForm';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { useIntimacyStore } from '../../store/useIntimacyStore';
import { useToastStore } from '../../store/useToastStore';

export function IntimacyAddRecordPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);

  const {
    currentRecord,
    privacySettings,
    isLoadingRecord,
    fetchRecordById,
    fetchPrivacySettings,
    createRecord,
    updateRecord,
    subscribeRealtime,
  } = useIntimacyStore();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    fetchPrivacySettings();
    if (isEditing && id) {
      fetchRecordById(id);
    }
    const unsub = subscribeRealtime(fetchPrivacySettings);
    return () => unsub();
  }, [isEditing, id, fetchPrivacySettings, fetchRecordById, subscribeRealtime]);

  const handleSubmitRecord = async (payload) => {
    setSubmitError('');
    setSubmitting(true);
    try {
      if (isEditing) {
        const updated = await updateRecord(id, payload);
        addToast({ type: 'success', message: 'Memory updated' });
        navigate(`/intimacy/records/${updated.id}`);
      } else {
        const created = await createRecord(payload);
        addToast({ type: 'success', message: 'Moment saved privately' });
        navigate(`/intimacy/records/${created.id}`);
      }
    } catch (err) {
      setSubmitError(err?.details?.[0]?.message || err?.message || 'Unable to save moment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-20 sm:p-6 lg:pb-10">
      <RomanceHeader
        title={isEditing ? 'Edit Memory' : 'Add a Moment'}
        subtitle={
          isEditing
            ? 'Refine the details of your private memory'
            : 'Capture a moment — kept private by default'
        }
        showAddButton={false}
      />

      {isEditing && isLoadingRecord ? (
        <LoadingSkeleton count={4} />
      ) : (
        <AddMomentForm
          initialRecord={isEditing ? currentRecord : null}
          partners={privacySettings?.partners || []}
          isSubmitting={submitting}
          submitError={submitError}
          onSubmitRecord={handleSubmitRecord}
          onCancel={() => navigate(isEditing ? `/intimacy/records/${id}` : '/intimacy')}
        />
      )}
    </div>
  );
}
