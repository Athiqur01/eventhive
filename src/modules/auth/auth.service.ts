import bcrypt from "bcrypt"
import { pool } from "../../config/db";
import jwt, { type SignOptions } from "jsonwebtoken"
import { config } from "../../config/env";
import { AppError } from "../../middleware/error.middleware";

//! signup operation
const signUp= async(payload: any)=>{
    const{name, email, password, role}= payload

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
const login= async(payload: any)=>{
    const {email, password}= payload
     //1. Check whether the user exist 
     //2. Check whether the password match
     //3. Check the user status
     //4. If pass all then generate jwt token 
     //5. set user to req

     if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        password.length === 0
        ) {
        throw new AppError("Valid email or paaword is required", 400)
        }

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