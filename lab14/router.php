<?php
declare(strict_types=1);

require_once __DIR__ . '/src/api.php';

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
$method = $_SERVER['REQUEST_METHOD'];
if ($path === '/') {
    header('Location: /lab14/', true, 302);
    return;
}
if ($path === '/lab14/submit.php') {
    require __DIR__ . '/submit.php';
    return;
}

if (str_starts_with($path, '/api/')) {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    $body = $_POST;
    try {
        if ($method === 'POST' && rtrim($path, '/') === '/api/photos' && $contentType === 'application/json') {
            $decoded = json_decode(file_get_contents('php://input'), false, 512, JSON_THROW_ON_ERROR);
            if (!$decoded instanceof stdClass) {
                throw new JsonException('Expected a JSON object.');
            }
            $body = (array) $decoded;
        }
        $response = route_api($method, $path, $_GET, $body, $origin);
    } catch (JsonException) {
        $response = ['status' => 400, 'headers' => cors_headers($origin), 'body' => ['error' => 'JSON өгөгдөл буруу байна.']];
    } catch (RuntimeException $error) {
        error_log($error->getMessage());
        $response = ['status' => 500, 'headers' => cors_headers($origin), 'body' => ['error' => 'Өгөгдөл хадгалах хэсэгт алдаа гарлаа.']];
    }
    http_response_code($response['status']);
    foreach ($response['headers'] as $name => $value) {
        header("$name: $value");
    }
    if ($response['body'] !== null) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($response['body'], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    }
    return;
}

$assets = [
    '/lab14/' => [__DIR__ . '/index.html', 'text/html; charset=utf-8'],
    '/lab14/index.html' => [__DIR__ . '/index.html', 'text/html; charset=utf-8'],
    '/lab14/app.js' => [__DIR__ . '/app.js', 'text/javascript; charset=utf-8'],
    '/shared/style.css' => [__DIR__ . '/../shared/style.css', 'text/css; charset=utf-8'],
];
if (preg_match('~^/shared/img/photo[1-6]\.jpg$~D', $path)) {
    $assets[$path] = [__DIR__ . '/..' . $path, 'image/jpeg'];
}
if (isset($assets[$path]) && in_array($method, ['GET', 'HEAD'], true)) {
    [$file, $type] = $assets[$path];
    header('Content-Type: ' . $type);
    if ($method === 'GET') {
        readfile($file);
    }
    return;
}
http_response_code(404);
header('Content-Type: text/plain; charset=utf-8');
echo 'Хуудас олдсонгүй.';
