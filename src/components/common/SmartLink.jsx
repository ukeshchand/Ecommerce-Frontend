import { Link } from 'react-router-dom';
import { isSafeUrl } from '../../utils/validation';

/** Site-relative links use the router; absolute http(s) links open in a new tab; anything else is not linked. */
export default function SmartLink({ href, children, ...props }) {
  const value = String(href || '').trim();
  if (value.startsWith('/') && !value.startsWith('//')) return <Link to={value} {...props}>{children}</Link>;
  if (isSafeUrl(value)) return <a href={value} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
  return <span {...props}>{children}</span>;
}
