import dotenv from "dotenv"
import path from "path"

dotenv.config({
    path: path.join(process.cwd(), ".env")
})

export const config={
    database_url: process.env.DATABASE_URL as string,
    jwt_secret: process.env.JWT_SECRET as string,
    jwt_expire_in: process.env.JWT_EXPIRES_IN as string,
    port: process.env.PORT
}