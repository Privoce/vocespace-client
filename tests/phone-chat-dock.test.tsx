import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MeetingDock, MeetingMembers, MeetingChat, MeetingToolsPanel, type MeetingButtonProps, type MeetingInputProps } from '@vocespace/ui';

const Button = ({ children, onPress, label, disabled }: MeetingButtonProps) =>
  <button aria-label={label} onClick={onPress} disabled={disabled}>{children}</button>;
const Icon = () => null;
const Input = ({ value, onChangeText, placeholder }: MeetingInputProps) =>
  <input aria-label={placeholder} value={value} onChange={(event) => onChangeText(event.target.value)} />;
function Harness() {
  const [expanded, setExpanded] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [fileOpen, setFileOpen] = useState(false);
  return <>
    <MeetingDock Button={Button} Icon={Icon} chatLabel="Chat" expandLabel="Expand chat"
      expanded={expanded} onExpand={() => setExpanded(!expanded)} toolsOpen={toolsOpen}
      tools={<MeetingToolsPanel items={[{ id: 'files', label: 'Files', icon: null,
        content: (close) => <button onClick={() => { close(); setFileOpen(true); }}>View files</button> }]}
        onSelect={() => setToolsOpen(false)} />}
      chat={<MeetingChat Button={Button} Input={Input} Icon={Icon} compact={!expanded}
        maxLength={4000} draft={draft} onDraft={setDraft} onSend={() => {}} messages={[]} placeholder="Message"
        emptyLabel="No messages" sendLabel="Send"
        composerTools={<button onClick={() => setToolsOpen(!toolsOpen)}>Tools</button>} />} />
    {fileOpen && <div role="dialog" aria-label="Files"><button onClick={() => setFileOpen(false)}>Close files</button></div>}
  </>;
}
afterEach(cleanup);
it('keeps one composer and its draft when chat and the unmasked tools panel expand', () => {
  render(<Harness />);
  const composer = screen.getByRole('textbox', { name: 'Message' });
  fireEvent.change(composer, { target: { value: 'Unsent draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Expand chat' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tools' }));
  expect(screen.getAllByRole('textbox')).toHaveLength(1);
  expect(screen.getByRole('textbox')).toBe(composer);
  expect((composer as HTMLInputElement).value).toBe('Unsent draft');
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'View files' }));
  expect(screen.getByRole('dialog', { name: 'Files' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'View files' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Close files' }));
  fireEvent.click(screen.getByRole('button', { name: 'Expand chat' }));
  expect(screen.getByRole('textbox')).toBe(composer);
  expect((composer as HTMLInputElement).value).toBe('Unsent draft');
});

it('accepts presses on the tool label and disables the entire pending tool', () => {
  let presses = 0;
  const item = { id: 'board', label: 'Whiteboard', icon: null, content: <span>Pen icon</span>, onPress: () => { presses++; } };
  const view = render(<MeetingToolsPanel items={[item]} />);
  fireEvent.click(screen.getByText('Whiteboard'));
  expect(presses).toBe(1);
  view.rerender(<MeetingToolsPanel items={[{ ...item, disabled: true }]} />);
  fireEvent.click(screen.getByText('Whiteboard'));
  expect(presses).toBe(1);
});

vi.mock('@/components/Chat/fs', () => ({ FS: () => null }));
vi.mock('@/components/Icon/index', () => ({ SvgResource: () => null }));
vi.mock('@/components/Chat/shared', () => ({
  ChatMsgItemCmp: () => <li>Message</li>,
  ChatMsgTimeSplit: () => null,
}));
it('opens the web history at its end without waiting for an animation', async () => {
  const { ChatContent } = await import('../apps/web/components/Chat/pc');
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(1200);
  try {
    const model = {
      t: (key: string) => key, isLocal: () => false, value: '', device: 'pc',
      chatMsg: { msgs: [{ id: '1', sender: { id: 'sender' } }] },
    };
    const { container } = render(<ChatContent model={model as any} />);
    const history = Array.from(container.querySelectorAll('div')).find((node) => node.scrollTop === 1200);
    expect(history?.querySelector('li')?.textContent).toBe('Message');
  } finally {
    height.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('opens actions for the selected member even with duplicate names and skips self', () => {
  const open = vi.fn();
  const members = [
    { id: 'self', name: 'Me', local: true },
    { id: 'one', name: 'Guest' },
    { id: 'two', name: 'Guest' },
  ];
  render(<MeetingMembers members={members} Button={Button} Icon={Icon} onMemberPress={open} />);
  fireEvent.click(screen.getByText('Me'));
  fireEvent.click(screen.getAllByText('Guest')[1]);
  fireEvent.click(screen.getAllByText('G')[0]);
  expect(open.mock.calls).toEqual([[members[2]], [members[1]]]);
});

it.each([true, false])('opens actions only through a remote chat sender (compact=%s)', (compact) => {
  const open = vi.fn();
  render(
    <MeetingChat Button={Button} Icon={Icon} Input={Input} compact={compact}
      maxLength={4000} draft="" onDraft={() => {}} onSend={() => {}} placeholder="Message"
      emptyLabel="No messages" sendLabel="Send" messages={[
        { id: '1', name: 'Me', text: 'Hello', local: true, onSenderPress: open },
        { id: '2', name: 'Guest', text: 'Hi', local: false, onSenderPress: open },
      ]} />,
  );
  fireEvent.click(screen.getByText('Me'));
  fireEvent.click(screen.getByText('Hi'));
  expect(open).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Guest'));
  if (!compact) fireEvent.click(screen.getByText('G'));
  expect(open).toHaveBeenCalledTimes(compact ? 1 : 2);
});
