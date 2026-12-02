-- ============================================================================
-- AVSA S4 — Tablas transaccionales con columnas EXACTAS del modelo Java
-- Generado desde las anotaciones @Column de los modelos Spring Data R2DBC
-- ============================================================================

USE avsa_db;
GO

-- ============================================================================
-- 1. customer_orders_s4
--    Columnas exactas del modelo CustomerOrder.java
-- ============================================================================
IF OBJECT_ID('dbo.customer_order_details_s4', 'U') IS NOT NULL
    DROP TABLE dbo.customer_order_details_s4;
IF OBJECT_ID('dbo.customer_orders_s4', 'U') IS NOT NULL
    DROP TABLE dbo.customer_orders_s4;
GO

CREATE TABLE dbo.customer_orders_s4 (
    id                      BIGINT        IDENTITY(1,1) PRIMARY KEY,
    order_number            VARCHAR(50)   NOT NULL UNIQUE,
    customer_id             VARCHAR(100)  NOT NULL,
    customer_name           VARCHAR(200)  NOT NULL,
    order_date              DATE          NOT NULL,
    estimated_delivery_date DATE          NULL,
    status                  VARCHAR(20)   NOT NULL DEFAULT 'CONFIRMED',
    remarks                 VARCHAR(MAX)  NULL,
    subtotal                DECIMAL(12,2) NOT NULL DEFAULT 0,
    igv                     DECIMAL(12,2) NOT NULL DEFAULT 0,
    total                   DECIMAL(12,2) NOT NULL DEFAULT 0,
    active                  BIT           NOT NULL DEFAULT 1,
    created_at              DATETIME2     NULL,
    updated_at              DATETIME2     NULL,

    CONSTRAINT CK_co_s4_status CHECK (status IN ('PENDING','CONFIRMED','IN_PROCESS','DELIVERED','CANCELLED'))
);
CREATE INDEX IX_co_s4_customer_id ON dbo.customer_orders_s4 (customer_id);
CREATE INDEX IX_co_s4_order_date  ON dbo.customer_orders_s4 (order_date);
PRINT '>>> customer_orders_s4 creada.';
GO

-- ============================================================================
-- 2. customer_order_details_s4
--    Columnas exactas del modelo CustomerOrderDetail.java
-- ============================================================================
CREATE TABLE dbo.customer_order_details_s4 (
    id           BIGINT        IDENTITY(1,1) PRIMARY KEY,
    order_id     BIGINT        NOT NULL,
    product_id   VARCHAR(100)  NOT NULL,
    product_name VARCHAR(200)  NOT NULL,
    product_unit VARCHAR(50)   NULL,
    quantity     INT           NOT NULL,
    unit_price   DECIMAL(12,2) NOT NULL,
    subtotal     DECIMAL(12,2) NOT NULL,
    remark       VARCHAR(MAX)  NULL,
    created_at   DATETIME2     NULL,

    CONSTRAINT FK_cod_s4_order  FOREIGN KEY (order_id) REFERENCES dbo.customer_orders_s4 (id) ON DELETE CASCADE,
    CONSTRAINT CK_cod_s4_qty    CHECK (quantity > 0)
);
CREATE INDEX IX_cod_s4_order_id ON dbo.customer_order_details_s4 (order_id);
PRINT '>>> customer_order_details_s4 creada.';
GO

-- ============================================================================
-- 3. agrochemical_applications
--    Columnas exactas del modelo AgrochemicalApplication.java
-- ============================================================================
IF OBJECT_ID('dbo.agrochemical_application_details', 'U') IS NOT NULL
    DROP TABLE dbo.agrochemical_application_details;
IF OBJECT_ID('dbo.agrochemical_applications', 'U') IS NOT NULL
    DROP TABLE dbo.agrochemical_applications;
GO

CREATE TABLE dbo.agrochemical_applications (
    id                  BIGINT        IDENTITY(1,1) PRIMARY KEY,
    application_number  VARCHAR(50)   NOT NULL UNIQUE,
    field_name          VARCHAR(200)  NOT NULL,
    area_hectares       DECIMAL(10,2) NOT NULL,
    application_date    DATE          NOT NULL,
    responsible         VARCHAR(200)  NOT NULL,
    temperature_celsius DECIMAL(5,2)  NULL,
    humidity_percentage DECIMAL(5,2)  NULL,
    wind_conditions     VARCHAR(20)   NULL,
    status              VARCHAR(20)   NOT NULL DEFAULT 'SCHEDULED',
    remarks             VARCHAR(MAX)  NULL,
    total_products      INT           NOT NULL DEFAULT 0,
    total_cost          DECIMAL(12,2) NOT NULL DEFAULT 0,
    active              BIT           NOT NULL DEFAULT 1,
    created_at          DATETIME2     NULL,
    updated_at          DATETIME2     NULL,

    CONSTRAINT CK_aa_s4_status CHECK (status IN ('SCHEDULED','IN_PROCESS','COMPLETED','CANCELLED'))
);
CREATE INDEX IX_aa_s4_date ON dbo.agrochemical_applications (application_date);
PRINT '>>> agrochemical_applications creada.';
GO

-- ============================================================================
-- 4. agrochemical_application_details
--    Columnas exactas del modelo AgrochemicalApplicationDetail.java
-- ============================================================================
CREATE TABLE dbo.agrochemical_application_details (
    id                     BIGINT        IDENTITY(1,1) PRIMARY KEY,
    application_id         BIGINT        NOT NULL,
    agrochemical_id        VARCHAR(100)  NOT NULL,
    agrochemical_name      VARCHAR(200)  NOT NULL,
    category               VARCHAR(50)   NULL,
    applied_dose           DECIMAL(10,2) NOT NULL,
    unit_measure           VARCHAR(20)   NOT NULL,
    treated_area_hectares  DECIMAL(10,2) NOT NULL,
    unit_cost              DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_cost             DECIMAL(12,2) NOT NULL DEFAULT 0,
    remark                 VARCHAR(MAX)  NULL,
    created_at             DATETIME2     NULL,

    CONSTRAINT FK_aad_s4_app FOREIGN KEY (application_id) REFERENCES dbo.agrochemical_applications (id) ON DELETE CASCADE
);
CREATE INDEX IX_aad_s4_application_id ON dbo.agrochemical_application_details (application_id);
PRINT '>>> agrochemical_application_details creada.';
GO

-- ============================================================================
-- 5. VERIFICACIÓN
-- ============================================================================
SELECT
    t.name                                        AS [Tabla],
    SUM(p.rows)                                   AS [Filas],
    t.create_date                                 AS [Creada]
FROM sys.tables t
JOIN sys.partitions p ON t.object_id = p.object_id AND p.index_id IN (0,1)
WHERE t.name IN (
    'customer_orders_s4',
    'customer_order_details_s4',
    'agrochemical_applications',
    'agrochemical_application_details'
)
GROUP BY t.name, t.create_date
ORDER BY t.name;
GO

PRINT '';
PRINT '============================================';
PRINT ' S4 - 4 tablas recreadas con columnas correctas';
PRINT ' Listas y VACIAS para la presentacion';
PRINT '============================================';
