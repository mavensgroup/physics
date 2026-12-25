/** The MAVENs monogram. It takes the colour of the text around it, so it suits light and dark. */
export function GroupLogo() {
  return (
    <svg className="group-logo" viewBox="19 19 90 90" fill="currentColor" aria-hidden="true">
      <rect x="19" y="19" width="18" height="90" rx="2" />
      <rect x="91" y="19" width="18" height="90" rx="2" />
      <polygon opacity="0.65" points="40.5,19 62,64 62,91 40.5,46" />
      <polygon opacity="0.85" points="87.5,19 66,64 66,91 87.5,46" />
    </svg>
  );
}
