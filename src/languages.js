/**
 * The languages that can be highlighted, with the highlight.js grammar for each.
 */
import languages from './languages.json';

import apache from 'highlight.js/lib/languages/apache';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import go from 'highlight.js/lib/languages/go';
import graphql from 'highlight.js/lib/languages/graphql';
import http from 'highlight.js/lib/languages/http';
import ini from 'highlight.js/lib/languages/ini';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import kotlin from 'highlight.js/lib/languages/kotlin';
import less from 'highlight.js/lib/languages/less';
import lua from 'highlight.js/lib/languages/lua';
import makefile from 'highlight.js/lib/languages/makefile';
import markdown from 'highlight.js/lib/languages/markdown';
import nginx from 'highlight.js/lib/languages/nginx';
import objectivec from 'highlight.js/lib/languages/objectivec';
import perl from 'highlight.js/lib/languages/perl';
import php from 'highlight.js/lib/languages/php';
import phpTemplate from 'highlight.js/lib/languages/php-template';
import plaintext from 'highlight.js/lib/languages/plaintext';
import powershell from 'highlight.js/lib/languages/powershell';
import python from 'highlight.js/lib/languages/python';
import pythonRepl from 'highlight.js/lib/languages/python-repl';
import r from 'highlight.js/lib/languages/r';
import ruby from 'highlight.js/lib/languages/ruby';
import rust from 'highlight.js/lib/languages/rust';
import scss from 'highlight.js/lib/languages/scss';
import shell from 'highlight.js/lib/languages/shell';
import sql from 'highlight.js/lib/languages/sql';
import swift from 'highlight.js/lib/languages/swift';
import twig from 'highlight.js/lib/languages/twig';
import typescript from 'highlight.js/lib/languages/typescript';
import vbnet from 'highlight.js/lib/languages/vbnet';
import wasm from 'highlight.js/lib/languages/wasm';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

const GRAMMARS = {
	apache,
	bash,
	c,
	cpp,
	csharp,
	css,
	diff,
	dockerfile,
	go,
	graphql,
	http,
	ini,
	java,
	javascript,
	json,
	kotlin,
	less,
	lua,
	makefile,
	markdown,
	nginx,
	objectivec,
	perl,
	php,
	'php-template': phpTemplate,
	plaintext,
	powershell,
	python,
	'python-repl': pythonRepl,
	r,
	ruby,
	rust,
	scss,
	shell,
	sql,
	swift,
	twig,
	typescript,
	vbnet,
	wasm,
	xml,
	yaml,
};

export const LANGUAGES = languages;

export const LANGUAGE_NAMES = languages.map( ( { name } ) => name );

/**
 * Registers every supported grammar on a highlight.js instance.
 *
 * @param {Object} hljs A highlight.js core instance.
 * @return {Object} The same instance.
 */
export function registerLanguages( hljs ) {
	LANGUAGE_NAMES.forEach( ( name ) => {
		hljs.registerLanguage( name, GRAMMARS[ name ] );
	} );
	return hljs;
}

/**
 * Gets the display label for a language name.
 *
 * @param {string} name A highlight.js language name.
 * @return {string} The label, or the name when it is not in the list.
 */
export function getLanguageLabel( name ) {
	const language = languages.find( ( item ) => item.name === name );
	return language ? language.label : name;
}
