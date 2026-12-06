// In-app routing for plain left clicks that have a handler. Without a handler
// the browser keeps its native navigation (for example a "#sync" hash link).
export function handleNavClick(e, onClick) {
  if (
    !onClick ||
    e.button !== 0 ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.altKey
  )
    return;
  e.preventDefault();
  onClick(e);
}
