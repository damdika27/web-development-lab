<?php
declare(strict_types=1);

require_once __DIR__ . '/submission.php';

function storage_path(): string
{
    return getenv('LAB14_DATA_FILE') ?: __DIR__ . '/../data/photos.json';
}

/** The lock file stays at the same path when the JSON file is replaced. */
function photo_store(bool $write, callable $operation, ?string $file = null): mixed
{
    $file ??= storage_path();
    $lock = fopen($file . '.lock', 'c+b');
    if ($lock === false) {
        throw new RuntimeException('Cannot open storage lock.');
    }
    $temp = null;
    try {
        if (!flock($lock, $write ? LOCK_EX : LOCK_SH)) {
            throw new RuntimeException('Cannot lock photo storage.');
        }
        $source = is_file($file) ? $file : __DIR__ . '/../data/seed.json';
        $contents = file_get_contents($source);
        if ($contents === false) {
            throw new RuntimeException('Cannot read photo storage.');
        }
        try {
            $photos = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $error) {
            throw new RuntimeException('Invalid photo storage.', 0, $error);
        }
        if (!is_array($photos) || !array_is_list($photos)) {
            throw new RuntimeException('Expected a list of photos.');
        }
        $result = $operation($photos);
        if ($write && $result !== null) {
            $temp = tempnam(dirname($file), 'photo-');
            $encoded = json_encode($photos, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
            if ($temp === false || file_put_contents($temp, $encoded . PHP_EOL) !== strlen($encoded . PHP_EOL)
                || !rename($temp, $file)) {
                throw new RuntimeException('Cannot save photo storage.');
            }
        }
        return $result;
    } finally {
        if (is_string($temp) && is_file($temp)) {
            unlink($temp);
        }
        fclose($lock);
    }
}

function list_photos(array $query = [], ?string $file = null): array
{
    $photos = photo_store(false, static fn(array $rows): array => $rows, $file);
    return paginate(filter_photos($photos, $query), input_int($query, 'page', 1),
        input_int($query, 'perPage', 6));
}

function like_photo(int $id, ?string $file = null): ?array
{
    return photo_store(true, static function (array &$photos) use ($id): ?array {
        foreach ($photos as $index => $photo) {
            if ($photo['id'] === $id) {
                $photos[$index]['likes']++;
                return $photos[$index];
            }
        }
        return null;
    }, $file);
}

function create_photo(array $submission, ?string $file = null): array
{
    $validated = validate_submission($submission);
    if (!$validated['valid']) {
        return ['errors' => $validated['errors']];
    }
    return photo_store(true, static function (array &$photos) use ($validated): array {
        $id = $photos ? max(array_column($photos, 'id')) + 1 : 1;
        $photo = $validated['values'];
        $photo['id'] = $id;
        $photo['tags'] = $validated['tags'];
        $photo['likes'] = 0;
        $number = ($id - 1) % 6 + 1;
        $photo['image'] = "/shared/img/photo$number.jpg";
        $photos[] = $photo;
        return $photo;
    }, $file);
}
