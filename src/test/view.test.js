import { describe, expect, it } from 'vitest';
import { highlight } from '../view';

/**
 * Adds a highlighted Code block to the page.
 *
 * @param {string} html     Markup for inside the code element.
 * @param {string} language The language attribute.
 * @return {HTMLElement} The code element.
 */
function addBlock( html, language ) {
	document.body.innerHTML = `<pre class="wp-block-code"><code data-hm-language="${ language }">${ html }</code></pre>`;
	return document.querySelector( 'code' );
}

describe( 'highlight', () => {
	it( 'wraps tokens without changing the text', () => {
		const code = addBlock(
			'&lt;?php\n\t// a &amp;amp; b\n$x = <a href="/y">link( 1 )</a>;\n\n  echo "&lt;b&gt;";',
			'php'
		);
		const before = code.textContent;

		highlight( document );

		expect( code.textContent ).toBe( before );
		expect(
			code.querySelectorAll( '.hm-code-token' ).length
		).toBeGreaterThan( 0 );
		expect( code.querySelector( 'a[href="/y"]' ).textContent ).toBe(
			'link( 1 )'
		);
		expect( code.hasAttribute( 'data-hm-highlighted' ) ).toBe( true );
	} );

	it( 'records the detected language for auto', () => {
		const code = addBlock( 'function a() { return 1; }', 'auto' );

		highlight( document );

		expect( code.dataset.hmDetectedLanguage ).toBeTruthy();
	} );

	it( 'does not process a block twice', () => {
		const code = addBlock( 'const a = 1;', 'javascript' );

		highlight( document );
		const html = code.innerHTML;
		highlight( document );

		expect( code.innerHTML ).toBe( html );
	} );

	it( 'exposes the function for other scripts', () => {
		expect( window.hmCodeHighlighting.highlight ).toBe( highlight );
	} );
} );
