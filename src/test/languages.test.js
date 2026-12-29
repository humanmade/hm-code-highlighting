import { describe, expect, it } from 'vitest';
import hljs from 'highlight.js/lib/core';
import {
	LANGUAGES,
	LANGUAGE_NAMES,
	getLanguageLabel,
	registerLanguages,
} from '../languages';
import { readFileSync } from 'fs';
import { join } from 'path';

describe( 'languages', () => {
	it( 'registers a grammar for every listed language', () => {
		registerLanguages( hljs );

		LANGUAGE_NAMES.forEach( ( name ) => {
			expect( hljs.getLanguage( name ) ).toBeDefined();
		} );
	} );

	it( 'gives every language a label and no duplicates', () => {
		LANGUAGES.forEach( ( { label } ) => {
			expect( label ).toEqual( expect.any( String ) );
		} );
		expect( new Set( LANGUAGE_NAMES ).size ).toBe( LANGUAGE_NAMES.length );
	} );

	it( 'looks up labels, falling back to the name', () => {
		expect( getLanguageLabel( 'cpp' ) ).toBe( 'C++' );
		expect( getLanguageLabel( 'unknown' ) ).toBe( 'unknown' );
	} );

	it( 'is the list the PHP side reads', () => {
		const file = readFileSync(
			join( __dirname, '../languages.json' ),
			'utf8'
		);
		expect( JSON.parse( file ).map( ( { name } ) => name ) ).toEqual(
			LANGUAGE_NAMES
		);
	} );
} );
