import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken"
import { config } from "../config/env";
import { pool } from "../config/db";
import {  type Role } from "../types";

export const auth=(...roles: Role[])=>{
    return async(req: Request, res: Response, next: NextFunction)=>{
        // 1-> Check if the token exists
        // 2-> Verify Token
        // 3-> Check if the user exists
        // 4-> Is the user status Active
        const token= req.headers.authorization as string
        //console.log("Token: ",token)
        
        if(!token){
            return res.status(401).json({
                success: false,
                message: "Missing/ Invalid Token"
            })
        }
        const token2= token.startsWith('Bearer ')? token.split(" ")[1]: token as string
        if(!token2){
            return res.status(401).json({
                success: false,
                message: "Missing/ Invalid Token"
            })
        }
        console.log("tokrn 2",token2)
        const decode= jwt.verify(token2, config.jwt_secret) as JwtPayload
        const user= await pool.query(`
            SELECT * FROM users WHERE id=$1
            `, [decode.id])

        if(user.rowCount===0){
            return res.status(401).json({
                success: false,
                message: "Missing/ Invalid Token"
            })
        }

        if(roles.length && !roles.includes(user.rows[0].role)){
            return res.status(403).json({
                success: false,
                message: "Caller is not an organizer"
            })
        }
        req.user=decode
        //console.log("verified:",user.rowCount)
        next()

} 
}
