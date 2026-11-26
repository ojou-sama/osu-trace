// How page links report a click.
import { getContext, setContext } from 'svelte';
import type { PageKey } from '#lib/shared/pages.ts';

type Nav = { readonly disabled: boolean; move: (key: PageKey) => void };

const KEY = Symbol('page-nav');

export const setNav = (nav: Nav) => setContext(KEY, nav);
export const getNav = () => getContext<Nav>(KEY);
