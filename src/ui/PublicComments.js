import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, View } from 'react-native';
import { Image } from 'expo-image';
import { currentSession, get, hasSession, post } from '../api';
import { applyComment, commentAction, commentCount, mayDelete } from '../commentThread';
import { t } from '../i18n';
import { useApp } from '../state';
import { C, R } from '../theme';
import { Button, Input, Skel, T } from './index';
import Sheet from './Sheet';
import { useNativeConfirmation } from './systemDialogs';

const copy = {
  en: {
    title: 'Comments', intro: 'Questions and comments about this ad, visible to everyone.',
    empty: 'No comments yet. Be the first to ask something.', login: 'Sign in to comment',
    write: 'Write a comment…', send: 'Post', remove: 'Delete', confirm: 'Delete comment?',
    waiting: 'Waiting for approval', seller: 'Advertiser', team: 'SajiloWay team',
  },
  ne: {
    title: 'टिप्पणीहरू', intro: 'यो विज्ञापनबारे प्रश्न र टिप्पणी, सबैले देख्न सक्छन्।',
    empty: 'अहिलेसम्म कुनै टिप्पणी छैन। पहिलो प्रश्न तपाईं सोध्नुहोस्।', login: 'टिप्पणी गर्न साइन इन गर्नुहोस्',
    write: 'टिप्पणी लेख्नुहोस्…', send: 'पठाउनुहोस्', remove: 'मेटाउनुहोस्', confirm: 'टिप्पणी मेटाउने हो?',
    waiting: 'स्वीकृतिको पर्खाइमा', seller: 'विज्ञापनदाता', team: 'SajiloWay टोली',
  },
};

export default function PublicComments({ ad, navigation, active = true, onOpenChange = undefined }) {
  const { token, me, lang } = useApp();
  const [open, setOpen] = useState(false);
  const afterLogin = useRef(false);
  const show = useCallback(value => {
    setOpen(value);
    onOpenChange?.(value);
  }, [onOpenChange]);
  useEffect(() => {
    if (!active || !afterLogin.current) return;
    if (!token) { afterLogin.current = false; return; }
    // The previous route stays mounted during its 120ms exit animation.
    const timer = setTimeout(() => { afterLogin.current = false; show(true); }, 150);
    return () => clearTimeout(timer);
  }, [active, token, show]);
  const login = () => {
    afterLogin.current = true;
    show(false);
    navigation.push('Login', { mode: 'in' });
  };
  // Never carry another member's draft, delete controls or pending rows across sessions.
  return <Thread key={[ad.id, lang, token ? me?.me?.id || 'member' : 'guest'].join(':')}
    id={ad.id} labels={copy[lang] || copy.en} token={token} login={login}
    active={active} open={open} show={show} />;
}

function Thread({ id, labels: l, token, login, active, open, show }) {
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState('');
  const [confirm, ask] = useState(null);
  const reader = useRef(null);
  const writing = useRef(false);
  const lastRead = useRef(0);

  const read = useCallback(async (quiet = false) => {
    if (reader.current || writing.current) return;
    const request = reader.current = new AbortController();
    if (!quiet) setLoading(true);
    try {
      const data = await get('/items/' + id + '/comments', null, { fresh: true, signal: request.signal });
      if (request.signal.aborted || (token ? !currentSession(token) : hasSession())) return;
      if (!Array.isArray(data?.rows)) throw Error(t('Something went wrong. Please try again.'));
      lastRead.current = Date.now();
      setThread(data);
      setReadError('');
    } catch (e) {
      if (!request.signal.aborted) setReadError(e.message);
    } finally {
      if (reader.current === request) {
        reader.current = null;
        setLoading(false);
      }
    }
  }, [id, token]);

  useEffect(() => {
    if (!active) return;
    // Fetch the count once per ad. Match the website's six-second refresh
    // only while the conversation is open and the app is in the foreground.
    if (!lastRead.current || (open && Date.now() - lastRead.current > 6000)) read();
    const timer = open && setInterval(() => {
      if (AppState.currentState !== 'background' && !(typeof document !== 'undefined' && document.hidden)) read(true);
    }, 6000);
    return () => {
      if (timer) clearInterval(timer);
      reader.current?.abort();
      reader.current = null;
    };
  }, [active, open, read]);

  const submit = async (removeId = null) => {
    if (writing.current || !currentSession(token)) return;
    const action = commentAction(id, thread, draft, removeId);
    if (!action) return;
    writing.current = true;
    reader.current?.abort();
    reader.current = null;
    setLoading(false);
    setBusy(true);
    setError('');
    ask(null);
    try {
      const result = await post(action.path, action.body);
      if (!currentSession(token)) return;
      if (!result || (removeId === null && !result.row?.id)) throw Error(t('Something went wrong. Please try again.'));
      setThread(applyComment(thread, result, removeId));
      if (removeId === null) {
        setDraft('');
        Keyboard.dismiss();
      }
      setReadError('');
      lastRead.current = Date.now();
    } catch (e) {
      if (currentSession(token)) setError(e.message);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  const native = useNativeConfirmation(confirm, () => submit(confirm.id), () => ask(null));
  const count = commentCount(thread);
  const close = () => { ask(null); show(false); };
  const composer = thread && <View style={{ paddingHorizontal: 20, gap: 8 }}>
    <T size={13} color={C.g}>{l.intro}</T>
    {!!error && <T accessibilityRole="alert" size={13} color={C.red}>{error}</T>}
    {token ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <Input testID="comment-body" value={draft} onChangeText={value => { setError(''); setDraft(value); }}
        editable={!busy} placeholder={l.write} accessibilityLabel={l.write} multiline maxLength={1000}
        style={{ flex: 1, height: 68, borderRadius: R.tile, paddingHorizontal: 12 }}
        inputStyle={{ paddingVertical: 10, textAlignVertical: 'top' }} />
      <Button testID="comment-post" title={l.send} busy={busy} disabled={draft.trim().length < 2}
        small full={false} style={{ alignSelf: 'center', paddingHorizontal: 14 }} onPress={() => submit()} />
    </View> : <Button title={l.login} onPress={login} />}
  </View>;
  return <>
    <Button testID="ad-comments" icon={count > 999 ? undefined : 'chat'} small kind="o"
      title={count ? l.title + ' (' + count + ')' : l.title}
      style={count ? { flex: 1.2, paddingHorizontal: 5, gap: 4 } : { flex: 1 }}
      onPress={() => show(true)} />
    <Sheet open={open} title={l.title} onClose={close} followEnd bottom={composer}>
      {!thread && loading && <View style={{ gap: 10 }}><Skel w="45%" h={14} /><Skel w="82%" h={16} /></View>}
      {thread && !thread.rows.length && <T size={14} color={C.g}>{l.empty}</T>}
      {thread?.rows.map(row => (
        <Comment key={row.id} row={row} labels={l} disabled={busy}
          remove={token && mayDelete(thread, row) ? () => ask({ id: row.id, question: l.confirm, destructive: true }) : null}
          confirming={!native && confirm?.id === row.id} cancel={() => ask(null)} onConfirm={() => submit(row.id)} />
      ))}
      {!!readError && <View style={{ gap: 10 }}>
        <T accessibilityRole="alert" size={13} color={C.red}>{readError}</T>
        <Button small kind="g" title={t('Try again')} busy={loading} onPress={() => read()} />
      </View>}
    </Sheet>
  </>;
}

function Comment({ row, labels: l, remove, confirming, cancel, onConfirm, disabled }) {
  const tag = row.team ? l.team : row.seller ? l.seller : '';
  return <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderColor: C.line }}>
    <View style={{ width: 36, height: 36, borderRadius: 18, overflow: 'hidden', backgroundColor: C.y, alignItems: 'center', justifyContent: 'center' }}>
      {row.avatar ? <Image source={{ uri: row.avatar }} style={{ width: 36, height: 36 }} /> :
        <T w="b" color={C.yInk} size={12}>{row.initials || row.name?.slice(0, 1)}</T>}
    </View>
    <View style={{ flex: 1, gap: 4 }}>
      <T w="b" size={14}>{row.name}</T>
      <T size={12} color={C.g}>{[tag, row.when, row.pending && l.waiting].filter(Boolean).join(' · ')}</T>
      <T>{row.body}</T>
      {remove && (confirming ? <View style={{ gap: 6 }}>
        <T w="s">{l.confirm}</T>
        <Button small title={l.remove} disabled={disabled} onPress={onConfirm} />
        <Button small kind="g" title={t('Cancel')} onPress={cancel} />
      </View> : <Button small full={false} kind="link" color={C.red} title={l.remove}
        disabled={disabled} style={{ paddingHorizontal: 2 }} onPress={remove} />)}
    </View>
  </View>;
}
