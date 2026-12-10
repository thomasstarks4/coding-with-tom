<?php
declare(strict_types=1);

// A source checkout serves tracker assets under /public, while the browser stays on /goal-tracker/.
ob_start(static function (string $html): string {
    return str_replace(
        ['src="./', 'href="./'],
        ['src="/public/goal-tracker/', 'href="/public/goal-tracker/'],
        $html
    );
});

require dirname(__DIR__) . '/public/goal-tracker/index.php';
