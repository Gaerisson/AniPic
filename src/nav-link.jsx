import { handleNavClick } from "./nav-click.js";
export function NavLink({ href, onClick, children, ...props }) {
  return (
    <a href={href} {...props} onClick={(e) => handleNavClick(e, onClick)}>
      {children}
    </a>
  );
}
