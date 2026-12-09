<?php
declare(strict_types=1);

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function input_string(array $source, string $key, string $default = ''): string
{
    $value = $source[$key] ?? null;
    return is_string($value) ? trim($value) : $default;
}

function input_int(array $source, string $key, int $default = 0): int
{
    $value = $source[$key] ?? null;
    if (is_int($value)) {
        return $value;
    }
    if (!is_string($value)) {
        return $default;
    }
    $value = trim($value);
    if (!preg_match('/^[+-]?\d+$/D', $value)) {
        return $default;
    }
    $digits = ltrim(ltrim($value, '+-'), '0');
    $canonical = ($value[0] === '-' && $digits !== '' ? '-' : '') . ($digits ?: '0');
    $integer = filter_var($canonical, FILTER_VALIDATE_INT);
    return $integer === false ? $default : $integer;
}

function norm_text(string $value): string
{
    static $map = null;
    $upper = 'АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ';
    $lower = 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';
    $map ??= array_combine(preg_split('//u', $upper, -1, PREG_SPLIT_NO_EMPTY),
        preg_split('//u', $lower, -1, PREG_SPLIT_NO_EMPTY));
    $collapsed = preg_replace('/\s+/u', ' ', $value);
    return strtolower(strtr(trim($collapsed ?? $value), $map));
}

function mn_compare(string $a, string $b): int
{
    static $rank = null;
    $rank ??= array_flip(preg_split('//u', 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя', -1, PREG_SPLIT_NO_EMPTY));
    $left = preg_split('//u', norm_text($a), -1, PREG_SPLIT_NO_EMPTY);
    $right = preg_split('//u', norm_text($b), -1, PREG_SPLIT_NO_EMPTY);
    if ($left === false || $right === false) {
        return strcmp(norm_text($a), norm_text($b));
    }
    $length = min(count($left), count($right));
    for ($i = 0; $i < $length; $i++) {
        if ($left[$i] === $right[$i]) {
            continue;
        }
        $one = $rank[$left[$i]] ?? PHP_INT_MAX;
        $two = $rank[$right[$i]] ?? PHP_INT_MAX;
        return $one === $two ? strcmp($left[$i], $right[$i]) : $one <=> $two;
    }
    return count($left) <=> count($right);
}

function filter_photos(array $photos, array $filters = []): array
{
    $query = norm_text(input_string($filters, 'q'));
    $category = input_string($filters, 'category');
    $sort = input_string($filters, 'sort', 'date');
    $filtered = array_values(array_filter($photos, static function (array $photo) use ($query, $category): bool {
        $haystack = norm_text(implode(' ', [$photo['title'], $photo['place'], ...$photo['tags']]));
        return ($category === '' || $category === $photo['category'])
            && ($query === '' || str_contains($haystack, $query));
    }));
    usort($filtered, static function (array $a, array $b) use ($sort): int {
        $comparison = match ($sort) {
            'title' => mn_compare($a['title'], $b['title']),
            'likes' => $b['likes'] <=> $a['likes'],
            default => strcmp($b['date'], $a['date']),
        };
        return $comparison ?: ($a['id'] <=> $b['id']);
    });
    return $filtered;
}

function paginate(array $items, int $page = 1, int $perPage = 6): array
{
    $total = count($items);
    $perPage = min(50, max(1, $perPage));
    $totalPages = max(1, (int) ceil($total / $perPage));
    $page = min($totalPages, max(1, $page));
    return [
        'items' => array_slice(array_values($items), ($page - 1) * $perPage, $perPage),
        'page' => $page, 'perPage' => $perPage, 'total' => $total, 'totalPages' => $totalPages,
    ];
}
