import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
	clearBlockHighlights,
	hasValidRanges,
	highlightBlock,
} from '../editor/highlights';

const SOURCE = '<?php\nfunction greet() {\n\treturn 1;\n}';

/**
 * Adds a Group-like wrapper with a code element, and stands in for the Custom Highlight API.
 *
 * @return {{wrapper: HTMLElement, code: HTMLElement}} The elements.
 */
function addBlock() {
	document.body.innerHTML = `<div id="wrapper"><pre><code>${ SOURCE.replace(
		/</g,
		'&lt;'
	) }</code></pre></div><p>After</p>`;
	return {
		wrapper: document.getElementById( 'wrapper' ),
		code: document.querySelector( 'code' ),
	};
}

/**
 * Waits for the next animation frame.
 *
 * @return {Promise<void>} Resolves after the frame.
 */
function nextFrame() {
	return new Promise( ( resolve ) =>
		window.requestAnimationFrame( resolve )
	);
}

describe( 'editor highlights', () => {
	beforeAll( () => {
		window.CSS = { highlights: new Map() };
		window.Highlight = class extends Set {};
	} );

	afterEach( () => {
		clearBlockHighlights( document, 'a' );
		document.body.innerHTML = '';
	} );

	it( 'treats freshly drawn ranges as valid', () => {
		const { code } = addBlock();
		highlightBlock( document, 'a', code, 'php', true, vi.fn() );

		const ranges = [ ...window.CSS.highlights.get( 'hm-code-keyword' ) ];
		expect( ranges.length ).toBeGreaterThan( 0 );
		expect(
			hasValidRanges( {
				code,
				ranges: ranges.map( ( range ) => ( { range } ) ),
			} )
		).toBe( true );
	} );

	it( 'redraws a block when an ancestor is moved', async () => {
		const { wrapper, code } = addBlock();
		const redraw = vi.fn( () =>
			highlightBlock( document, 'a', code, 'php', true, redraw )
		);
		highlightBlock( document, 'a', code, 'php', true, redraw );

		document.body.append( wrapper );
		await nextFrame();
		await nextFrame();

		expect( redraw ).toHaveBeenCalledTimes( 1 );
		const ranges = [ ...window.CSS.highlights.get( 'hm-code-keyword' ) ];
		expect( ranges.every( ( range ) => ! range.collapsed ) ).toBe( true );
	} );

	it( 'redraws a block when its code children are replaced', async () => {
		const { code } = addBlock();
		const redraw = vi.fn( () =>
			highlightBlock( document, 'a', code, 'php', true, redraw )
		);
		highlightBlock( document, 'a', code, 'php', true, redraw );

		code.replaceChildren( document.createTextNode( SOURCE ) );
		await nextFrame();
		await nextFrame();

		expect( redraw ).toHaveBeenCalledTimes( 1 );
		const ranges = [ ...window.CSS.highlights.get( 'hm-code-keyword' ) ];
		expect( ranges.every( ( range ) => ! range.collapsed ) ).toBe( true );
	} );

	it( 'does not redraw when an edit leaves the ranges valid', async () => {
		const { code } = addBlock();
		const redraw = vi.fn();
		highlightBlock( document, 'a', code, 'php', true, redraw );

		code.append( document.createTextNode( '\n// more' ) );
		await nextFrame();
		await nextFrame();

		expect( redraw ).not.toHaveBeenCalled();
	} );

	it( 'stops watching once the last block is cleared', async () => {
		const { wrapper, code } = addBlock();
		const redraw = vi.fn();
		highlightBlock( document, 'a', code, 'php', true, redraw );
		clearBlockHighlights( document, 'a' );

		document.body.append( wrapper );
		await nextFrame();
		await nextFrame();

		expect( redraw ).not.toHaveBeenCalled();
	} );
} );
