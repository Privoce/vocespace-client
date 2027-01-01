// Report entry immediately, coalesce movement, and never replay a move after leaving.
export function bindPointerHover(
  element: HTMLElement,
  move: (event: MouseEvent) => void,
  remove: () => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let next = 0;
  const reset = () => {
    clearTimeout(timer);
    next = 0;
  };
  const update = (event: MouseEvent) => {
    clearTimeout(timer);
    const send = () => {
      next = Date.now() + 100;
      move(event);
    };
    const delay = next - Date.now();
    if (delay > 0) timer = setTimeout(send, delay);
    else send();
  };
  const leave = () => {
    reset();
    remove();
  };
  element.addEventListener('mouseenter', update);
  element.addEventListener('mousemove', update);
  element.addEventListener('mouseleave', leave);
  return () => {
    reset();
    element.removeEventListener('mouseenter', update);
    element.removeEventListener('mousemove', update);
    element.removeEventListener('mouseleave', leave);
  };
}
