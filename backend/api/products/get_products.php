<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/db.php"; // should create $conn (mysqli)

// Build base URL, e.g. http://localhost/quickcart-api
$scheme  = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https" : "http";
$host    = $_SERVER['HTTP_HOST'];
$baseUrl = $scheme . "://" . $host . "/quickcart-api";

// ---------- Build WHERE and LIMIT from query params ----------

// base condition
$where = "1=1";

// featured=1  -> only featured products
if (isset($_GET["featured"]) && $_GET["featured"] == "1") {
    $where .= " AND is_featured = 1";
}

// optional category filter if you have category_id column
if (isset($_GET["category_id"])) {
    $categoryId = (int)$_GET["category_id"];
    if ($categoryId > 0) {
        $where .= " AND category_id = " . $categoryId;
    }
}

// optional min/max price
if (isset($_GET["minPrice"])) {
    $minPrice = (float)$_GET["minPrice"];
    $where   .= " AND price >= " . $minPrice;
}
if (isset($_GET["maxPrice"])) {
    $maxPrice = (float)$_GET["maxPrice"];
    $where   .= " AND price <= " . $maxPrice;
}

// optional search by name
if (isset($_GET["search"]) && $_GET["search"] !== "") {
    $search = $conn->real_escape_string($_GET["search"]);
    $where .= " AND name LIKE '%" . $search . "%'";
}

// limit=N
$limitClause = "";
if (isset($_GET["limit"])) {
    $limit = (int)$_GET["limit"];
    if ($limit > 0) {
        $limitClause = " LIMIT " . $limit;
    }
}

// Build query. We use SELECT * so we don't break if some columns are missing.
$sql = "
    SELECT *
    FROM products
    WHERE $where
    ORDER BY id DESC
    $limitClause
";

$res = $conn->query($sql);

// If SQL failed, return JSON error (so React shows a clear message)
if (!$res) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "SQL ERROR",
        "error"   => $conn->error
    ]);
    exit;
}

$data = [];

while ($row = $res->fetch_assoc()) {
    $image = isset($row["image"]) ? $row["image"] : "";

    // Build FULL image URL:
    if ($image !== "" && strpos($image, "http") !== 0) {
        if (strpos($image, "uploads/") === 0) {
            $imageFull = $baseUrl . "/" . ltrim($image, "/");
        } else {
            // assume it's just a filename -> uploads/products/<filename>
            $imageFull = $baseUrl . "/uploads/products/" . ltrim($image, "/");
        }
    } else {
        $imageFull = $image;
    }

    $data[] = [
        "id"          => isset($row["id"]) ? (int)$row["id"] : 0,
        "name"        => isset($row["name"]) ? $row["name"] : "",
        "price"       => isset($row["price"]) ? (float)$row["price"] : 0,
        "sale_price"  => isset($row["sale_price"]) ? (float)$row["sale_price"] : null,
        "image"       => $imageFull,                             // React uses product.image
        "unit"        => isset($row["unit"]) ? $row["unit"] : "",
        "is_featured" => isset($row["is_featured"]) ? (int)$row["is_featured"] : 0,
    ];
}

echo json_encode([
    "success" => true,
    "data"    => $data
]);