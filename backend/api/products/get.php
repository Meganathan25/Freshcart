<?php
require_once '../../config/db.php';

try {
    // Base query
    $sql = "SELECT * FROM products WHERE is_active = 1";
    $params = [];

    // Filter by Category
    if (isset($_GET['category']) && $_GET['category'] !== 'all') {
        $sql .= " AND category_id = :category_id";
        $params[':category_id'] = $_GET['category'];
    }

    // Filter by Price Range
    if (isset($_GET['min_price'])) {
        $sql .= " AND price >= :min_price";
        $params[':min_price'] = $_GET['min_price'];
    }
    if (isset($_GET['max_price'])) {
        $sql .= " AND price <= :max_price";
        $params[':max_price'] = $_GET['max_price'];
    }

    // Search Query
    if (isset($_GET['search']) && !empty($_GET['search'])) {
        $sql .= " AND name LIKE :search";
        $params[':search'] = '%' . $_GET['search'] . '%';
    }

    // Sorting
    $sort = isset($_GET['sort']) ? $_GET['sort'] : 'featured';
    switch ($sort) {
        case 'price_low':
            $sql .= " ORDER BY price ASC";
            break;
        case 'price_high':
            $sql .= " ORDER BY price DESC";
            break;
        case 'newest':
            $sql .= " ORDER BY created_at DESC";
            break;
        case 'sale':
            $sql .= " AND sale_price IS NOT NULL ORDER BY created_at DESC";
            break;
        default: // featured
            $sql .= " ORDER BY is_featured DESC, created_at DESC";
            break;
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => $products
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error fetching products: ' . $e->getMessage()
    ]);
}
?>