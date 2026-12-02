import type { Request, Response } from "express";
import { authService } from "./auth.service";

//! signin
const signUp= async(req: Request, res: Response)=>{

    try{
        console.log(req.body)
    const result= await authService.signUp(req.body)
    res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result.rows[0]
    })

    }catch(error: any){
        if(error.code==="23505"){
            return res.status(409).json({
                success: false,
                message: "Email already registered",
                error
            })
        }
        else if(error.code==="23514"){
            return res.status(400).json({
                success: false,
                message: "validation failed ",
                error
            })
        }
        else{
            return res.status(500).json({
                success: false,
                message: "Internal server error",
                error
            })
        }
        console.log(error)

    }

}
//! login operation
const login= async(req: Request, res: Response)=>{
    //console.log(req.query)
    const result= await authService.login(req.body)
    res.status(200).json({
        success: true,
        message: "Login successful",
        data: result.data
       })
    // try{
    //     const { email, password } = req.body ?? {};

    //     // 400: validation failure
    //     if (
    //     typeof email !== 'string' ||
    //     typeof password !== 'string' ||
    //     !/^\S+@\S+\.\S+$/.test(email) ||
    //     password.length === 0
    //     ) {
    //     return res.status(400).json({
    //         success: false, 
    //         message: 'Valid email and password are required' });
    //     }
    //     const result= await authService.login(req.body)
    //     if(result.user.rowCount===0){
    //         return res.status(401).json({
    //             success: false,
    //             message: "Invalid user or password"
    //         })
    //     }
    //    // console.log("user",result.user)
    //    res.status(200).json({
    //     success: true,
    //     message: "Login successful",
    //     data: result.data
    //    })


    // }catch(error){
    //  console.log(error)
    // }

}

export const authController={
    signUp,
    login
}