<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/api.php';

$passed = $failed = 0;
$sections = [];
function check(string $name, mixed $actual, mixed $expected): void
{
    global $passed, $failed;
    if ($actual !== $expected) {
        $failed++;
        fwrite(STDERR, "FAIL $name: " . var_export($actual, true) . ' !== ' . var_export($expected, true) . PHP_EOL);
        return;
    }
    $passed++;
}

function cases(string $prefix, callable $fn, array $rows): void
{
    foreach ($rows as $i => [$args, $expected]) {
        check($prefix . ' #' . ($i + 1), $fn(...$args), $expected);
    }
}

$photos = json_decode(file_get_contents(__DIR__ . '/../data/seed.json'), true, 512, JSON_THROW_ON_ERROR);
$clean = ['title' => 'Уулын зураг', 'place' => 'Төв аймаг', 'date' => '2024-02-29', 'category' => 'nature', 'tags' => 'уул, хавар, уул'];
$ids = static fn(array $rows): array => array_column($rows, 'id');

cases('e', 'e', [
    [[''], ''], [['<b>Төв</b>'], '&lt;b&gt;Төв&lt;/b&gt;'], [['"'], '&quot;'], [["'"], '&#039;'],
    [['a & b'], 'a &amp; b'], [['Монгол'], 'Монгол'], [['&lt;'], '&amp;lt;'], [["\xFF"], "\u{FFFD}"],
]);
cases('input_string', 'input_string', [
    [[['x' => '  foo  '], 'x'], 'foo'], [[[], 'x'], ''], [[[], 'x', 'none'], 'none'],
    [[['x' => ['foo']], 'x', 'fallback'], 'fallback'], [[['x' => 12], 'x', 'fallback'], 'fallback'],
    [[['x' => '0'], 'x'], '0'], [[['x' => "\t \n"], 'x'], ''],
]);
cases('input_int', 'input_int', [
    [[['x' => 12], 'x'], 12], [[['x' => ' 42 '], 'x'], 42], [[['x' => '0042'], 'x'], 42],
    [[['x' => '+03'], 'x'], 3], [[['x' => '-03'], 'x'], -3], [[['x' => '-0'], 'x'], 0],
    [[['x' => '2e3'], 'x', 7], 7], [[['x' => '1.5'], 'x', 7], 7],
    [[['x' => [1]], 'x', 7], 7], [[['x' => (string) PHP_INT_MAX], 'x'], PHP_INT_MAX],
    [[['x' => (string) PHP_INT_MIN], 'x'], PHP_INT_MIN],
    [[['x' => str_repeat('9', 80)], 'x', 7], 7],
]);
cases('norm_text', 'norm_text', [
    [[' ХӨВСГӨЛ '], 'хөвсгөл'], [["  Төв\tаймаг  "], 'төв аймаг'],
    [['ӨҮЁЁ'], 'өүёё'], [['ABC'], 'abc'], [["а\u{00a0}б"], 'а б'],
    [['   '], ''], [['123.'], '123.'],
]);
cases('mn_compare', static fn($a, $b) => mn_compare($a, $b) <=> 0, [
    [['О', 'Ө'], -1], [['Ү', 'У'], 1], [['Ё', 'Ж'], -1], [[' Бат ', 'бат'], 0],
    [['ар', 'арга'], -1], [['аян', 'арав'], 1], [['', 'A'], -1],
]);
cases('filter_photos', static fn($filters) => $ids(filter_photos($photos, $filters)), [
    [[[]], [6,5,4,3,2,1]], [[['category' => 'city']], [4,1]], [[['category' => 'nature']], [6,5,3,2]],
    [[['q' => ' ХӨВСГӨЛ ']], [3]], [[['q' => 'хот']], [4,1]], [[['q' => 'олдохгүй']], []],
    [[['sort' => 'likes']], [5,2,3,6,1,4]], [[['category' => 'city', 'q' => 'төв']], []],
]);
cases('paginate', static function ($rows, $page, $perPage) {
    $result = paginate($rows, $page, $perPage);
    return [$result['items'], $result['page'], $result['perPage'], $result['total'], $result['totalPages']];
}, [
    [[[1,2,3], 1, 2], [[1,2],1,2,3,2]], [[[1,2,3], 2, 2], [[3],2,2,3,2]],
    [[[1,2,3], 80, 2], [[3],2,2,3,2]], [[[1,2,3], -5, 2], [[1,2],1,2,3,2]],
    [[[], 8, 5], [[],1,5,0,1]], [[[1,2,3], 2, 0], [[2],2,1,3,3]],
    [[[1,2,3], 1, 999], [[1,2,3],1,50,3,1]], [[[5 => 9, 9 => 10], 2, 1], [[10],2,1,2,2]],
]);
$sections['Helpers'] = $passed + $failed;

foreach ([
    'title' => ['', ' ', 'А', str_repeat('ө', 51), ['Ар'], null, 7, "\xFF"],
    'place' => ['', ' ', 'Б', str_repeat('ү', 51), ['Төв'], null],
    'date' => ['', '2023-02-29', '2024-02-30', '2024-13-01', '2024-2-01', '2024-06-00', '0000-01-01', ['2024-02-29']],
    'category' => ['', 'sea', ['nature'], 'NATURE'],
    'tags' => [str_repeat('а', 25), '1,2,3,4,5,6,7,8,9', "\xFF"],
] as $key => $badValues) {
    foreach ($badValues as $index => $value) {
        $result = validate_submission(array_replace($clean, [$key => $value]));
        check("invalid $key $index", [$result['valid'], array_keys($result['errors'])], [false, [$key]]);
    }
}
check('valid', validate_submission($clean)['valid'], true);
check('dedup tags', validate_submission($clean)['tags'], ['уул','хавар']);
check('sticky trims', validate_submission(array_replace($clean, ['title'=>' Уулын зураг ']))['values']['title'], 'Уулын зураг');
check('max length', validate_submission(array_replace($clean, ['title'=>str_repeat('ө', 50)]))['valid'], true);
check('empty tags', validate_submission(array_replace($clean, ['tags'=>'']))['tags'], []);
$sections['Validation'] = $passed + $failed - array_sum($sections);

$file = tempnam(sys_get_temp_dir(), 'lab14');
unlink($file);
try {
    cases('list_photos', static function ($query) use ($file) {
        $value = list_photos($query, $file);
        return [$value['total'], $value['page'], array_column($value['items'], 'id')];
    }, [
        [[[]], [6,1,[6,5,4,3,2,1]]], [[['q'=>'Төв']], [1,1,[2]]],
        [[['category'=>'city']], [2,1,[4,1]]], [[['sort'=>'likes']], [6,1,[5,2,3,6,1,4]]],
        [[['page'=>2,'perPage'=>2]], [6,2,[4,3]]], [[['page'=>9,'perPage'=>3]], [6,2,[3,2,1]]],
        [[['q'=>'xxx']], [0,1,[]]], [[['page'=>0,'perPage'=>-1]], [6,1,[6]]],
        [[['q'=>['a']]], [6,1,[6,5,4,3,2,1]]], [[['category'=>'city','q'=>'Улаанбаатар']], [2,1,[4,1]]],
    ]);
    foreach ([0, -1, 42, PHP_INT_MAX] as $invalid) {
        check("like missing $invalid", like_photo($invalid, $file), null);
    }
    check('failed like stays read only', is_file($file), false);
    check('like one', like_photo(1, $file)['likes'], 3);
    check('like one again', like_photo(1, $file)['likes'], 4);
    check('like five', like_photo(5, $file)['likes'], 9);
    $persisted = json_decode(file_get_contents($file), true);
    check('like persists', $persisted[0]['likes'], 4);
    check('like preserves another', $persisted[1]['likes'], 5);
    check('create requires fields', array_keys(create_photo([], $file)['errors']), ['title','place','date','category']);
    $a = create_photo($clean, $file);
    check('create id', $a['id'], 7);
    check('create likes', $a['likes'], 0);
    check('create tags', $a['tags'], ['уул','хавар']);
    check('create media', $a['image'], '/shared/img/photo1.jpg');
    check('create persists', list_photos(['q' => $clean['title']], $file)['total'], 1);
    $b = create_photo(array_replace($clean, ['category' => 'city', 'id' => 27, 'likes' => 100]), $file);
    check('create increments id', $b['id'], 8);
    check('create ignores client likes', $b['likes'], 0);
    check('create category', $b['category'], 'city');
    check('new photo is likeable', like_photo(8, $file)['likes'], 1);
    check('new total', list_photos([], $file)['total'], 8);
    $sections['Storage'] = $passed + $failed - array_sum($sections);

    putenv('LAB14_ALLOWED_ORIGINS=https://example.test');
    cases('cors', static fn(?string $origin): ?string => cors_headers($origin)['Access-Control-Allow-Origin'] ?? null, [
        [[null], null], [['https://example.test'], 'https://example.test'],
        [['http://localhost:8000'], 'http://localhost:8000'],
        [['http://127.0.0.1:8014'], 'http://127.0.0.1:8014'],
        [['null'], null], [['https://localhost.example.test'], null], [['https://unlisted.test'], null],
    ]);
    check('cors vary', cors_headers(null)['Vary'], 'Origin');
    check('cors content header', cors_headers('http://localhost')['Access-Control-Allow-Headers'], 'Content-Type');

    $route = static fn($method, $path, $body = []) => route_api($method, $path, [], $body, 'http://localhost:8000', $file);
    cases('route status', static fn(...$args) => $route(...$args)['status'], [
        [['GET','/api/photos'],200], [['GET','/api/photos/'],200], [['POST','/api/photos',$clean],201],
        [['POST','/api/photos',[]],422], [['POST','/api/photos/1/like'],200], [['POST','/api/photos/99/like'],404],
        [['GET','/api/photos/1/like'],405], [['PATCH','/api/photos'],405], [['GET','/api/unknown'],404],
        [['OPTIONS','/api/photos'],204],
    ]);
    $preflight = $route('OPTIONS', '/api/photos/1/like');
    check('preflight empty body', $preflight['body'], null);
    check('preflight Allow', $preflight['headers']['Allow'], 'POST, OPTIONS');
    $sections['Routes'] = $passed + $failed - array_sum($sections);
} finally {
    foreach ([$file, "$file.lock"] as $path) {
        if (is_file($path)) {
            unlink($path);
        }
    }
}

foreach ($sections as $name => $count) {
    echo "$name: $count" . PHP_EOL;
}
echo "$passed passed, $failed failed." . PHP_EOL;
exit($failed > 0 ? 1 : 0);
