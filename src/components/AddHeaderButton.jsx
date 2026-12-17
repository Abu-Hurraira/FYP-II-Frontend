/** Green "+ Add ..." button used in page headers. */
/** Header button with a label and click handler. */
const AddHeaderButton = ({ label, onClick, className = "" }) => (
  <button
    type="button"
    onClick={onClick}
    className={`app-btn-primary shrink-0 ${className}`.trim()}
  >
    {label}
  </button>
);

export default AddHeaderButton;

