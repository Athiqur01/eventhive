import bcrypt from "bcrypt"
import { pool } from "../../config/db";
import jwt, { type SignOptions } from "jsonwebtoken"
import { config } from "../../config/env";
import { AppError } from "../../middleware/error.middleware";
import type { IUser } from "../../types";
import { LoginSchema, SignupSchema } from "./auth.schema";

//! signup operation
const signUp= async(payload: Omit<IUser, "id"| "created_at" |"updated_at">)=>{
    const parsed = SignupSchema.safeParse(payload);
    if (!parsed.success) {
       throw new AppError(
       'Validation failed',
       400,
       parsed.error.flatten().fieldErrors
      );
    }
    const{name, email, password, role}= payload
    console.log("userrr:", email)
    const user=await pool.query(`
        SELECT * FROM users WHERE email=$1
        `,[email])
        console.log("userrr:", user)
        if(user.rows.length){
            throw new AppError("Email already registeredd", 409)
        }
    const hashPassword= await bcrypt.hash(password,10)
    

    const result= await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
        `, [name, email, hashPassword, role])
        console.log(result)
        delete result.rows[0].password
        console.log(result)
        return result

}

//! login operation
const login= async(payload: Pick<IUser, "email" | "password">)=>{

    const parsed = LoginSchema.safeParse(payload);
    if (!parsed.success) {
       throw new AppError(
       'Validation failed',
       400,
       parsed.error.flatten().fieldErrors
      );
    }
    const {email, password}= payload
     

     const user= await pool.query(`
        SELECT * FROM users WHERE email=$1
        `, [email])
        //console.log(user)
        if(user.rowCount===0 ){
          throw new AppError("Invalid Email or password", 401)  
        }
        const decodePassword=await bcrypt.compare(password, user.rows[0].password)
        console.log(decodePassword, "check password")

        if(!decodePassword){
         throw new AppError("Invalid Email or password", 401) 
        }

        const jwtPayload={
            id: user.rows[0].id,
            role: user.rows[0].role
        }

        const jwt_token=  jwt.sign(jwtPayload, config.jwt_secret, {expiresIn: "7d"} )
        console.log(jwt_token)
        delete user.rows[0].password
        delete user.rows[0].created_at
        delete user.rows[0].updated_at
        delete user.rows[0].password
        const data={jwt_token, 
            user:user.rows[0]}

        return {user, data}

}

export const authService={
    signUp,
    login
}