<?php
declare(strict_types=1);

require_once __DIR__ . '/photos.php';

function cors_headers(?string $origin): array
{
    $headers = ['Vary' => 'Origin'];
    $configured = array_map('trim', explode(',', (string) getenv('LAB14_ALLOWED_ORIGINS')));
    if ($origin !== null && $origin !== ''
        && (in_array($origin, $configured, true) || preg_match('~^https?://(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$~D', $origin))) {
        $headers += [
            'Access-Control-Allow-Origin' => $origin,
            'Access-Control-Allow-Methods' => 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers' => 'Content-Type',
        ];
    }
    return $headers;
}

function route_api(string $method, string $path, array $query = [], array $body = [],
    ?string $origin = null, ?string $file = null): array
{
    $headers = cors_headers($origin);
    $route = rtrim($path, '/');
    $list = $route === '/api/photos';
    $like = preg_match('~^/api/photos/([1-9]\d*)/like$~D', $route, $matches) === 1;
    $response = static fn(int $status, ?array $data, array $extra = []): array =>
        ['status' => $status, 'headers' => $headers + $extra, 'body' => $data];
    if (!$list && !$like) {
        return $response(404, ['error' => 'Ийм API зам байхгүй.']);
    }
    $allowed = $list ? ['GET', 'POST', 'OPTIONS'] : ['POST', 'OPTIONS'];
    $allow = ['Allow' => implode(', ', $allowed)];
    if ($method === 'OPTIONS') {
        return $response(204, null, $allow);
    }
    if (!in_array($method, $allowed, true)) {
        return $response(405, ['error' => 'Хүсэлтийн аргыг дэмжихгүй.'], $allow);
    }
    if ($method === 'GET') {
        return $response(200, list_photos($query, $file));
    }
    if ($like) {
        $photo = like_photo(input_int(['id' => $matches[1]], 'id'), $file);
        return $photo === null ? $response(404, ['error' => 'Зураг олдсонгүй.']) : $response(200, $photo);
    }
    $photo = create_photo($body, $file);
    return isset($photo['errors']) ? $response(422, $photo) : $response(201, $photo);
}
