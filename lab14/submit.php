<?php
declare(strict_types=1);

require_once __DIR__ . '/src/photos.php';

$method = $_SERVER['REQUEST_METHOD'];
$submission = validate_submission([]);
$errors = [];
if ($method === 'POST') {
    $submission = validate_submission($_POST);
    $errors = $submission['errors'];
    if ($submission['valid']) {
        try {
            $photo = create_photo($_POST);
            header('Location: /lab14/?created=' . $photo['id'], true, 303);
            exit;
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            $errors['form'] = 'Зургийг хадгалж чадсангүй. Дахин оролдоно уу.';
            http_response_code(500);
        }
    } else {
        http_response_code(422);
    }
} elseif ($method !== 'GET') {
    http_response_code(405);
    header('Allow: GET, POST');
    exit;
}

$values = $submission['values'];
$fields = [
    'title' => ['Зургийн нэр', 'text'], 'place' => ['Газар', 'text'],
    'date' => ['Огноо', 'date'], 'category' => ['Ангилал', 'select'], 'tags' => ['Шошго (таслалаар)', 'text'],
];
?>
<!doctype html>
<html lang="mn">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Лаб 14 · Зураг бүртгэх</title>
  <link rel="stylesheet" href="/shared/style.css">
</head>
<body>
<header><div class="wrap"><strong>Веб зохиомж · Лаб 14</strong><a href="/lab14/">Цомог руу буцах</a></div></header>
<main class="wrap">
  <h1>Зураг бүртгэх</h1>
  <?php if ($errors !== []): ?><p role="alert" class="error"><?= e($errors['form'] ?? 'Тэмдэглэсэн талбаруудаа шалгана уу.') ?></p><?php endif; ?>
  <form class="panel" method="post" action="/lab14/submit.php" novalidate>
    <?php foreach ($fields as $name => [$label, $type]): ?>
      <div class="field">
        <label for="<?= e($name) ?>"><?= e($label) ?></label>
        <?php $invalid = isset($errors[$name]); ?>
        <?php if ($type === 'select'): ?>
          <select required id="category" name="category" aria-invalid="<?= $invalid ? 'true' : 'false' ?>" aria-describedby="category-error">
            <option value="">Ангилал сонгох</option>
            <option value="nature" <?= $values['category'] === 'nature' ? 'selected' : '' ?>>Байгаль</option>
            <option value="city" <?= $values['category'] === 'city' ? 'selected' : '' ?>>Хот</option>
          </select>
        <?php else: ?>
          <input id="<?= e($name) ?>" name="<?= e($name) ?>" type="<?= e($type) ?>" value="<?= e($values[$name]) ?>"
            <?= $name !== 'tags' ? 'required' : '' ?> aria-invalid="<?= $invalid ? 'true' : 'false' ?>" aria-describedby="<?= e($name) ?>-error">
        <?php endif; ?>
        <small class="error" id="<?= e($name) ?>-error"><?= e($errors[$name] ?? '') ?></small>
      </div>
    <?php endforeach; ?>
    <div><button>Хадгалах</button></div>
  </form>
</main>
</body>
</html>
