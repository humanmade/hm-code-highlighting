<?php
/**
 * Plugin Name: HM Code Highlighting
 * Description: Syntax highlighting for the core Code block, with language auto-detection and colours that follow your theme.
 * Version: __VERSION__
 * Requires at least: 6.9
 * Requires PHP: 8.1
 * Author: Human Made Limited
 * Author URI: https://humanmade.com
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: hm-code-highlighting
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/inc/namespace.php';
require_once __DIR__ . '/inc/colors.php';

HM\Code_Highlighting\bootstrap();
