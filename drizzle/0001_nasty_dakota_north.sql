CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_name" varchar(100) NOT NULL,
	"price" integer NOT NULL,
	"description" text,
	"category" varchar(100),
	"image" text,
	"rating" jsonb DEFAULT '{"rate":0,"count":0}'::jsonb NOT NULL,
	"stok" integer DEFAULT 0 NOT NULL,
	"dibuat_pada" timestamp DEFAULT now() NOT NULL
);
