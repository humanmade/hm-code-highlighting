/**
 * Turns code into colour roles using highlight.js.
 */
import hljs from 'highlight.js/lib/core';
import { LANGUAGE_NAMES, registerLanguages } from './languages';

registerLanguages( hljs );

export const ROLES = [
	'comment',
	'keyword',
	'string',
	'number',
	'function',
	'type',
	'attribute',
	'meta',
	'addition',
	'deletion',
];

const SCOPE_ROLES = {
	comment: 'comment',
	quote: 'comment',
	keyword: 'keyword',
	'selector-tag': 'keyword',
	doctag: 'keyword',
	string: 'string',
	regexp: 'string',
	symbol: 'string',
	link: 'string',
	number: 'number',
	literal: 'number',
	bullet: 'number',
	title: 'function',
	section: 'function',
	type: 'type',
	built_in: 'type',
	class: 'type',
	'selector-class': 'type',
	'selector-id': 'type',
	attr: 'attribute',
	attribute: 'attribute',
	property: 'attribute',
	params: 'attribute',
	variable: 'attribute',
	'template-variable': 'attribute',
	'selector-attr': 'attribute',
	'selector-pseudo': 'attribute',
	meta: 'meta',
	tag: 'meta',
	name: 'meta',
	'template-tag': 'meta',
	addition: 'addition',
	deletion: 'deletion',
};

/**
 * Gets the colour role for a highlight.js element from its scope classes.
 *
 * Sub-scope classes such as `function_` are checked before the `hljs-*` class.
 *
 * @param {Element} element An element from highlight.js output.
 * @return {string|undefined} The role, or undefined when the scope has none.
 */
function getRole( element ) {
	const classes = Array.from( element.classList );
	const scopes = classes
		.filter( ( name ) => name.startsWith( 'hljs-' ) )
		.map( ( name ) => name.slice( 5 ) );

	if ( scopes.includes( 'title' ) ) {
		if ( classes.includes( 'function_' ) ) {
			return 'function';
		}
		if ( classes.includes( 'class_' ) ) {
			return 'type';
		}
	}
	if ( scopes.includes( 'char' ) && classes.includes( 'escape_' ) ) {
		return 'string';
	}

	return scopes.map( ( scope ) => SCOPE_ROLES[ scope ] ).find( Boolean );
}

/**
 * Finds the colour ranges in some code.
 *
 * @param {string} text     The code.
 * @param {string} language A highlight.js language name, or empty or `auto` to detect it.
 * @return {{language: string, tokens: Array<{start: number, end: number, role: string}>}}
 *   The language used and the ranges, as character offsets into the text.
 */
export function getTokens( text, language ) {
	let result;
	if ( language && language !== 'auto' ) {
		if ( ! hljs.getLanguage( language ) ) {
			return { language, tokens: [] };
		}
		result = hljs.highlight( text, { language, ignoreIllegals: true } );
	} else {
		result = hljs.highlightAuto( text, LANGUAGE_NAMES );
	}

	const template = document.createElement( 'template' );
	// A reference survives parsing, whereas a raw carriage return is normalised to a line feed.
	template.innerHTML = result.value.replace( /\r/g, '&#13;' );

	const walker = document.createTreeWalker(
		template.content,
		window.NodeFilter.SHOW_TEXT
	);
	const tokens = [];
	let offset = 0;

	for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
		const length = node.data.length;
		const parent = node.parentElement;
		const role = parent ? getRole( parent ) : undefined;
		const last = tokens[ tokens.length - 1 ];

		if ( role ) {
			if ( last && last.role === role && last.end === offset ) {
				last.end += length;
			} else {
				tokens.push( { start: offset, end: offset + length, role } );
			}
		}
		offset += length;
	}

	return { language: result.language || '', tokens };
}
