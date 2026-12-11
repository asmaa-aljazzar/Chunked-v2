import './Select.css'

// Use native select props and <option> children so forms keep keyboard support.
// Its shared CSS also styles the open picker in supporting browsers.
export default function Select({ className = '', children, ...props }) {
  return (
    <select {...props} className={`chunked-select ${className}`}>
      {children}
    </select>
  )
}
