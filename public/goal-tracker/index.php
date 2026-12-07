<?php
declare(strict_types=1);

if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit;
}

$templatePath = __DIR__ . '/view.html';
if (!is_file($templatePath) || !is_readable($templatePath)) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=UTF-8');
    echo 'The goal tracker is temporarily unavailable.';
    exit;
}

header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] === 'HEAD') {
    exit;
}

$template = file_get_contents($templatePath);
if ($template === false) {
    http_response_code(503);
    exit;
}

$apkPath = __DIR__ . '/goal-tracker.apk';
$downloadLink = is_file($apkPath) && is_readable($apkPath)
    ? '<a class="android-download" href="./download.php" download>Download Android APK</a>'
    : '';
echo str_replace('<!-- android-download -->', $downloadLink, $template);
