export default function StatusBadge({ status }) {
  const getStatusClass = () => {
    switch (status) {
      case 'APPROVED':
        return 'status-approved';
      case 'PENDING':
        return 'status-pending';
      case 'REJECTED':
        return 'status-rejected';
      case 'NONE':
      default:
        return 'bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm font-semibold';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'APPROVED':
        return 'Verified';
      case 'PENDING':
        return 'Pending Verification';
      case 'REJECTED':
        return 'Rejected';
      case 'NONE':
      default:
        return 'Not Submitted';
    }
  };

  return <span className={getStatusClass()}>{getStatusText()}</span>;
}
