import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AddIntimacyRecordForm } from '../../components/intimacy/AddIntimacyRecordForm';
import { IntimacyDashboardHeader } from '../../components/intimacy/IntimacyDashboardHeader';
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
  } = useIntimacyStore();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    fetchPrivacySettings();
    if (isEditing && id) {
      fetchRecordById(id);
    }
  }, [isEditing, id, fetchPrivacySettings, fetchRecordById]);

  const handleSubmitRecord = async (payload) => {
    setSubmitError('');
    setSubmitting(true);
    try {
      if (isEditing) {
        const updated = await updateRecord(id, payload);
        addToast({ type: 'success', message: 'Journal entry updated' });
        navigate(`/intimacy/records/${updated.id}`);
      } else {
        const created = await createRecord(payload);
        addToast({ type: 'success', message: 'Private record saved' });
        navigate(`/intimacy/records/${created.id}`);
      }
    } catch (err) {
      setSubmitError(err?.details?.[0]?.message || err?.message || 'Unable to save record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      <IntimacyDashboardHeader
        title={isEditing ? 'Edit Record' : 'Add Record'}
        subtitle={
          isEditing
            ? 'Update your private journal entry'
            : 'Record a moment with full privacy control'
        }
        showAddButton={false}
      />

      {isEditing && isLoadingRecord ? (
        <LoadingSkeleton count={4} />
      ) : (
        <AddIntimacyRecordForm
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
