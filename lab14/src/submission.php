<?php
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

function unicode_length(string $value): int
{
    $count = preg_match_all('/./us', $value);
    return $count === false ? -1 : $count;
}

function validate_submission(array $input): array
{
    $values = [
        'title' => input_string($input, 'title'),
        'place' => input_string($input, 'place'),
        'date' => input_string($input, 'date'),
        'category' => input_string($input, 'category'),
        'tags' => input_string($input, 'tags'),
    ];
    $errors = [];
    foreach (['title' => 'Нэр', 'place' => 'Газар'] as $key => $label) {
        $length = unicode_length($values[$key]);
        if ($length < 2 || $length > 50) {
            $errors[$key] = "$label 2–50 тэмдэгттэй байна.";
        }
    }
    $date = $values['date'];
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $date, $parts)
        || !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1])) {
        $errors['date'] = 'Огноог зөв оруулна уу.';
    }
    if (!in_array($values['category'], ['nature', 'city'], true)) {
        $errors['category'] = 'Ангиллаа сонгоно уу.';
    }
    $tags = array_values(array_unique(array_filter(array_map('trim', explode(',', $values['tags'])),
        static fn(string $tag): bool => $tag !== '')));
    if (unicode_length($values['tags']) < 0 || count($tags) > 8
        || array_filter($tags, static fn(string $tag): bool => unicode_length($tag) > 24)) {
        $errors['tags'] = '24 хүртэл тэмдэгттэй 8 хүртэл шошго оруулна уу.';
    }
    return ['valid' => $errors === [], 'errors' => $errors, 'values' => $values, 'tags' => $tags];
}
