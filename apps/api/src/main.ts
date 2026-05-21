import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { createWebOriginCorsCallback } from "./common/web-origin";

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    app.enableCors({
        origin: createWebOriginCorsCallback(),
        credentials: true,
    });
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
        }),
    );
    const port = Number(process.env.API_PORT ?? 4000);
    await app.listen(port, "0.0.0.0");
}

void bootstrap();
