-- WhatsApp button per vehicle and package: "show", "hide", or NULL for the site setting.
ALTER TABLE "vehicles" ADD COLUMN "whatsappButton" TEXT;
ALTER TABLE "packages" ADD COLUMN "whatsappButton" TEXT;
